import { BrowserWindow, screen, type Display, type Rectangle } from 'electron';
import type { PetAction } from '@codex-pets-desktop/pet-domain';
import type { EventEmitter } from 'node:events';
import {
    BehaviorSubject,
    distinctUntilChanged,
    fromEvent,
    interval,
    Subject,
    Subscription,
    take,
    takeUntil,
    timer,
} from 'rxjs';
import { PetActionEvents } from '../pet/pet-action-events';
import { petHostPlatforms } from '../platform/pet-host-platform.constants';
import { PetWindowActionController } from './pet-window-action-controller';
import { PetWindowCaptureProtectionService } from './pet-window-capture-protection-service';
import { PetWindowSizeService } from './pet-window-size-service';

const petWindowScreenMargin = 60;
const hoverTrackingIntervalMs = 100;
const actionResetDelayMs = 180;
const petWindowMessages = {
    rendererReloadFailed: 'Failed to reload the pet overlay renderer.',
} as const;
const petWindowEvents = {
    closed: 'closed',
    hide: 'hide',
    move: 'move',
    readyToShow: 'ready-to-show',
    resize: 'resize',
    show: 'show',
} as const;

interface PetWindowControllerOptions {
    actionController: PetWindowActionController;
    actionEvents: PetActionEvents;
    captureProtection: PetWindowCaptureProtectionService;
    preloadPath: string;
    sizeService: PetWindowSizeService;
}

export class PetWindowController {
    private petWindow: BrowserWindow | null = null;
    private actionResetSubscription: Subscription | null = null;
    private hoverTrackingSubscription: Subscription | null = null;
    private nativeWindowSubscription: Subscription | null = null;
    private readonly hoverTrackingStopped$ = new Subject<void>();
    private windowClosed$ = new Subject<void>();
    private rendererUrl: string | null = null;
    private restorableWindowBounds: Rectangle | null = null;
    private lastWindowPosition: { x: number; y: number } | null = null;
    private suppressMoveAction = false;
    private isMovementActionActive = false;
    private isHovered = false;
    private isDisplayTrackingEnabled = false;
    private hasPet = false;
    private shouldShowPet = true;
    private currentAction: PetAction = 'idle';
    private readonly visibilitySubject = new BehaviorSubject(false);
    readonly visibilityChanges$ = this.visibilitySubject
        .asObservable()
        .pipe(distinctUntilChanged());

    constructor(private readonly options: PetWindowControllerOptions) {}

    createPetWindow(): BrowserWindow {
        const targetDisplay = this.getUserDisplay();
        const initialBounds =
            this.restorableWindowBounds ??
            this.getPetBoundsForDisplay(targetDisplay);
        this.restorableWindowBounds = null;
        this.lastWindowPosition = {
            x: initialBounds.x,
            y: initialBounds.y,
        };

        const platformWindowOptions =
            process.platform === petHostPlatforms.windows
                ? {
                      accentColor: false,
                      roundedCorners: false,
                  }
                : process.platform === petHostPlatforms.macOS
                  ? { type: 'panel' as const }
                  : {};

        this.petWindow = new BrowserWindow({
            ...initialBounds,
            frame: false,
            transparent: true,
            resizable: false,
            thickFrame: false,
            movable: true,
            focusable: false,
            hasShadow: false,
            minimizable: false,
            maximizable: false,
            skipTaskbar: true,
            fullscreenable: false,
            show: false,
            ...platformWindowOptions,
            webPreferences: {
                preload: this.options.preloadPath,
                contextIsolation: true,
                nodeIntegration: false,
                backgroundThrottling: false,
            },
        });
        this.petWindow.setContentBounds(initialBounds, false);
        this.petWindow.setMenuBarVisibility(false);
        if (process.platform === petHostPlatforms.windows) {
            this.petWindow.removeMenu();
        }
        this.petWindow.webContents.setBackgroundThrottling(false);
        this.windowClosed$ = new Subject<void>();

        this.options.captureProtection.apply(this.petWindow);
        this.applyOverlayWindowPolicy();
        this.subscribeToNativeWindowEvents(this.petWindow);
        this.keepInVisibleWorkArea();

        if (this.isDisplayTrackingEnabled) {
            this.startHoverTracking();
        }

        return this.petWindow;
    }

    getWindow(): BrowserWindow | null {
        return this.petWindow;
    }

    isPetVisible(): boolean {
        return this.hasPet && (this.petWindow?.isVisible() ?? false);
    }

    isPetAvailable(): boolean {
        return this.hasPet;
    }

    setPetAvailable(hasPet: boolean): void {
        this.hasPet = hasPet;

        if (!hasPet) {
            this.hideWindow();
        }
    }

    hidePetWindow(): void {
        this.shouldShowPet = false;
        this.hideWindow();
    }

    showPetWindow(): void {
        this.shouldShowPet = true;

        if (!this.hasPet) {
            this.publishVisibility();
            return;
        }

        if (
            process.platform === petHostPlatforms.windows &&
            (this.petWindow === null || this.petWindow.isDestroyed())
        ) {
            this.recreateWindowsPetWindow();
            return;
        }

        this.showWindow();
    }

    reloadPetWindow(): void {
        this.petWindow?.webContents.reloadIgnoringCache();
    }

    startDisplayTracking(): void {
        this.isDisplayTrackingEnabled = true;
        this.startHoverTracking();
    }

    stopDisplayTracking(): void {
        this.isDisplayTrackingEnabled = false;
        this.stopHoverTracking();
    }

    startResize(): void {
        this.suppressMoveAction = true;
    }

    finishResize(): void {
        if (!this.petWindow) {
            this.suppressMoveAction = false;
            return;
        }

        this.handleWindowResize();
        this.keepInVisibleWorkArea();

        const bounds = this.petWindow.getContentBounds();
        this.lastWindowPosition = {
            x: bounds.x,
            y: bounds.y,
        };

        timer(0)
            .pipe(takeUntil(this.windowClosed$))
            .subscribe(() => {
                this.suppressMoveAction = false;
            });
    }

    keepInVisibleWorkArea(): void {
        if (!this.petWindow) {
            return;
        }

        const bounds = this.petWindow.getContentBounds();
        const display = screen.getDisplayMatching(bounds);
        const workArea = display.workArea;
        const nextX = clamp(
            bounds.x,
            workArea.x,
            workArea.x + workArea.width - bounds.width,
        );
        const nextY = clamp(
            bounds.y,
            workArea.y,
            workArea.y + workArea.height - bounds.height,
        );

        if (bounds.x !== nextX || bounds.y !== nextY) {
            this.petWindow.setContentBounds(
                {
                    ...bounds,
                    x: nextX,
                    y: nextY,
                },
                false,
            );
        }
    }

    private applyOverlayWindowPolicy(): void {
        if (!this.petWindow) {
            return;
        }

        this.petWindow.setAlwaysOnTop(true, 'floating');

        if (process.platform === petHostPlatforms.macOS) {
            this.petWindow.setVisibleOnAllWorkspaces(true, {
                skipTransformProcessType: true,
                visibleOnFullScreen: true,
            });
            return;
        }

        this.petWindow.setVisibleOnAllWorkspaces(true);
    }

    private handleWindowResize(): void {
        if (!this.petWindow) {
            return;
        }

        const bounds = this.petWindow.getContentBounds();
        this.options.sizeService.updateFromNativeSize({
            width: bounds.width,
            height: bounds.height,
        });
        this.lastWindowPosition = {
            x: bounds.x,
            y: bounds.y,
        };
    }

    private getPetBoundsForDisplay(display: Display): Rectangle {
        const workArea = display.workArea;
        const size = this.options.sizeService.getSize();

        return {
            width: size.width,
            height: size.height,
            x: workArea.x + workArea.width - size.width - petWindowScreenMargin,
            y:
                workArea.y +
                workArea.height -
                size.height -
                petWindowScreenMargin,
        };
    }

    private getUserDisplay(): Display {
        return screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
    }

    private handleWindowMove(): void {
        if (!this.petWindow) {
            return;
        }

        const { x, y } = this.petWindow.getContentBounds();
        const previousPosition = this.lastWindowPosition;
        this.lastWindowPosition = { x, y };

        if (!previousPosition || this.suppressMoveAction) {
            return;
        }

        const action = this.options.actionController.getActionForMove({
            x: x - previousPosition.x,
            y: y - previousPosition.y,
        });

        if (action === 'idle') {
            this.emitHoverAction();
            return;
        }

        this.isMovementActionActive = true;
        this.emitAction(action);
        this.scheduleMovementActionReset();
    }

    private emitAction(action: PetAction): void {
        if (this.currentAction === action) {
            return;
        }

        this.currentAction = action;
        this.options.actionEvents.emit(action);
    }

    private scheduleMovementActionReset(): void {
        this.clearActionResetSubscription();
        this.actionResetSubscription = timer(actionResetDelayMs)
            .pipe(takeUntil(this.windowClosed$))
            .subscribe(() => {
                this.actionResetSubscription = null;
                this.isMovementActionActive = false;
                this.emitHoverAction();
            });
    }

    private clearActionResetSubscription(): void {
        if (!this.actionResetSubscription) {
            return;
        }

        this.actionResetSubscription.unsubscribe();
        this.actionResetSubscription = null;
    }

    private startHoverTracking(): void {
        if (this.hoverTrackingSubscription) {
            return;
        }

        this.hoverTrackingSubscription = interval(hoverTrackingIntervalMs)
            .pipe(
                takeUntil(this.hoverTrackingStopped$),
                takeUntil(this.windowClosed$),
            )
            .subscribe(() => {
                this.updateHoverAction();
            });
        timer(0)
            .pipe(
                takeUntil(this.hoverTrackingStopped$),
                takeUntil(this.windowClosed$),
            )
            .subscribe(() => {
                this.updateHoverAction();
            });
    }

    private stopHoverTracking(): void {
        if (!this.hoverTrackingSubscription) {
            return;
        }

        this.hoverTrackingStopped$.next();
        this.hoverTrackingSubscription.unsubscribe();
        this.hoverTrackingSubscription = null;
    }

    private updateHoverAction(): void {
        if (!this.petWindow) {
            return;
        }

        const nextIsHovered = this.isCursorInsideWindow();

        if (this.isHovered === nextIsHovered) {
            return;
        }

        this.isHovered = nextIsHovered;

        if (!this.isMovementActionActive) {
            this.emitHoverAction();
        }
    }

    private emitHoverAction(): void {
        this.emitAction(
            this.options.actionController.getActionForHover(this.isHovered),
        );
    }

    private isCursorInsideWindow(): boolean {
        if (!this.petWindow) {
            return false;
        }

        const cursor = screen.getCursorScreenPoint();
        const bounds = this.petWindow.getContentBounds();

        return (
            cursor.x >= bounds.x &&
            cursor.x <= bounds.x + bounds.width &&
            cursor.y >= bounds.y &&
            cursor.y <= bounds.y + bounds.height
        );
    }

    private subscribeToNativeWindowEvents(petWindow: BrowserWindow): void {
        this.nativeWindowSubscription?.unsubscribe();
        this.nativeWindowSubscription = new Subscription();

        const eventSource = petWindow as EventEmitter;

        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.readyToShow)
                .pipe(take(1), takeUntil(this.windowClosed$))
                .subscribe(() => {
                    if (this.petWindow !== petWindow) {
                        return;
                    }

                    this.options.captureProtection.apply(petWindow);
                    this.applyOverlayWindowPolicy();
                    if (this.hasPet && this.shouldShowPet) {
                        this.showWindow();
                    }
                }),
        );
        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.show)
                .pipe(takeUntil(this.windowClosed$))
                .subscribe(() => {
                    this.publishVisibility();
                }),
        );
        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.hide)
                .pipe(takeUntil(this.windowClosed$))
                .subscribe(() => {
                    this.publishVisibility();
                }),
        );
        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.closed)
                .pipe(take(1))
                .subscribe(() => {
                    this.windowClosed$.next();
                    this.windowClosed$.complete();
                    this.visibilitySubject.next(false);
                    this.petWindow = null;
                    this.lastWindowPosition = null;
                    this.clearActionResetSubscription();
                    this.stopHoverTracking();
                    this.nativeWindowSubscription?.unsubscribe();
                    this.nativeWindowSubscription = null;
                }),
        );
        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.move)
                .pipe(takeUntil(this.windowClosed$))
                .subscribe(() => {
                    this.handleWindowMove();
                }),
        );
        this.nativeWindowSubscription.add(
            fromEvent(eventSource, petWindowEvents.resize)
                .pipe(takeUntil(this.windowClosed$))
                .subscribe(() => {
                    this.handleWindowResize();
                }),
        );
    }

    private showWindow(): void {
        if (this.petWindow === null || this.petWindow.isDestroyed()) {
            return;
        }

        this.petWindow.moveTop();
        this.petWindow.showInactive();
        this.publishVisibility();
    }

    private hideWindow(): void {
        const petWindow = this.petWindow;

        if (petWindow === null || petWindow.isDestroyed()) {
            this.publishVisibility();
            return;
        }

        if (process.platform === petHostPlatforms.windows) {
            const rendererUrl = petWindow.webContents.getURL();

            if (rendererUrl.length > 0) {
                this.rendererUrl = rendererUrl;
                this.restorableWindowBounds = petWindow.getContentBounds();
                petWindow.destroy();
                return;
            }
        }

        petWindow.hide();
        this.publishVisibility();
    }

    private recreateWindowsPetWindow(): void {
        if (this.rendererUrl === null) {
            this.publishVisibility();
            return;
        }

        const petWindow = this.createPetWindow();

        void petWindow.loadURL(this.rendererUrl).catch((error: unknown) => {
            console.error(petWindowMessages.rendererReloadFailed, error);
        });
    }

    private publishVisibility(): void {
        this.visibilitySubject.next(this.isPetVisible());
    }
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
}
