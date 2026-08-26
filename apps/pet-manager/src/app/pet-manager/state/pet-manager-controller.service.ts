import {
    computed,
    Injectable,
    inject,
    signal,
    type OnDestroy,
} from '@angular/core';
import { PetSpriteAtlas } from '@codex-pets-desktop/pet-domain';
import type {
    AppPetManagerAction,
    AppPetManagerItem,
    AppPetManagerListRegion,
    PetManagerPetPreview,
    PetManagerState,
} from '@codex-pets-desktop/pet-shared';
import type { MenuItem } from 'primeng/api';
import { firstValueFrom, map, Subject, takeUntil, timer } from 'rxjs';
import { PetManagerHostService } from '../host/pet-manager-host.service';
import { PetManagerLanguageService } from '../i18n/pet-manager-language.service';
import { PetManagerThemeService } from '../theme/pet-manager-theme.service';
import { PetManagerActionMenuService } from './pet-manager-action-menu.service';

const overlayTransitionDelayMs = 0;

@Injectable()
export class PetManagerControllerService implements OnDestroy {
    private readonly host = inject(PetManagerHostService);
    private readonly actionMenu = inject(PetManagerActionMenuService);
    private readonly language = inject(PetManagerLanguageService);
    private readonly theme = inject(PetManagerThemeService);
    private readonly destroy$ = new Subject<void>();

    readonly state = signal<PetManagerState | null>(null);
    private readonly petPreviews = computed(
        () =>
            new Map<string, PetManagerPetPreview>(
                this.state()?.petPreviews.map(
                    (preview) => [preview.petId, preview] as const,
                ) ?? [],
            ),
    );
    readonly petForDelete = signal<AppPetManagerItem | null>(null);
    readonly addPetCommand = signal('');
    readonly addPetError = signal<string | null>(null);
    readonly isAddingPet = signal(false);
    readonly searchQuery = signal('');
    readonly languageCode = this.language.code;
    readonly languageOptions = this.language.options;
    readonly themeMode = this.theme.mode;
    readonly themeOptions = this.theme.options;
    readonly installedPetsCount = computed(
        () => this.state()?.installedPets?.length ?? 0,
    );

    readonly listRegion = computed<AppPetManagerListRegion | null>(() => {
        const state = this.state();
        const listRegion = state?.view.regions.find(
            (region) => region.kind === 'list',
        );

        return listRegion?.kind === 'list' ? listRegion : null;
    });

    readonly appActions = computed<readonly AppPetManagerAction[]>(() => {
        const state = this.state();
        const menuRegion = state?.view.regions.find(
            (region) => region.kind === 'menu-bar',
        );

        return menuRegion?.kind === 'menu-bar' ? menuRegion.items : [];
    });

    readonly petMenuItems = computed<ReadonlyMap<string, MenuItem[]>>(() => {
        const listRegion = this.listRegion();

        if (listRegion === null) {
            return new Map<string, MenuItem[]>();
        }

        return new Map(
            listRegion.items.map((item) => [
                item.petId,
                this.createMenuItemsFor(item),
            ]),
        );
    });

    readonly filteredListItems = computed<readonly AppPetManagerItem[]>(() => {
        const listRegion = this.listRegion();

        if (listRegion === null) {
            return [];
        }

        const query = this.searchQuery().trim().toLowerCase();

        if (query.length === 0) {
            return listRegion.items;
        }

        return listRegion.items.filter((item) =>
            [item.title, item.subtitle ?? '', item.petId]
                .join(' ')
                .toLowerCase()
                .includes(query),
        );
    });

    constructor() {
        this.host
            .petVisibilityChanges()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event) => {
                this.updateRunningPetControls(event.runningPetControls);
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    async reload(): Promise<void> {
        this.state.set(await this.host.getState());
    }

    async addPet(): Promise<void> {
        const command = this.addPetCommand().trim().toLowerCase();

        if (command.length === 0 || this.isAddingPet()) {
            return;
        }

        this.isAddingPet.set(true);
        this.addPetError.set(null);

        try {
            this.state.set(await this.host.addPet(command));
            this.addPetCommand.set('');
        } catch (error) {
            this.addPetError.set(createAddPetErrorMessage(error));
        } finally {
            this.isAddingPet.set(false);
        }
    }

    menuItemsFor(item: AppPetManagerItem): MenuItem[] {
        return this.petMenuItems().get(item.petId) ?? [];
    }

    private createMenuItemsFor(item: AppPetManagerItem): MenuItem[] {
        return this.actionMenu.createMenuItems(item, (action, menuItem) =>
            this.runAction(action, menuItem),
        );
    }

    previewUrlFor(petId: string): string | null {
        return this.previewFor(petId)?.spritesheetUrl ?? null;
    }

    previewBackgroundSizeFor(petId: string): string | null {
        const preview = this.previewFor(petId);

        return preview === null
            ? null
            : new PetSpriteAtlas(
                  preview.spriteVersionNumber,
              ).getBackgroundSize();
    }

    private previewFor(petId: string): PetManagerPetPreview | null {
        return this.petPreviews().get(petId) ?? null;
    }

    async selectPet(item: AppPetManagerItem): Promise<void> {
        const selectAction = item.menu.items.find(
            (action) => action.command.kind === 'select-pet',
        );

        if (selectAction === undefined) {
            return;
        }

        await this.runAction(selectAction, item);
    }

    async runAction(
        action: AppPetManagerAction,
        item?: AppPetManagerItem,
    ): Promise<void> {
        switch (action.command.kind) {
            case 'select-pet':
                this.state.set(await this.host.selectPet(action.command.petId));
                return;
            case 'delete-pet':
                await waitForOverlayTransition();
                this.petForDelete.set(item ?? null);
                return;
            case 'hide-running-pet':
                await this.host.hidePet();
                return;
            case 'show-running-pet':
                await this.host.showPet();
                return;
            case 'quit-application':
                await this.host.quitApp();
                return;
        }
    }

    async confirmDelete(): Promise<void> {
        const pet = this.petForDelete();

        if (pet === null) {
            return;
        }

        this.state.set(await this.host.deletePet(pet.petId));
    }

    closeDeletePrompt(): void {
        this.petForDelete.set(null);
    }

    updateSearchQuery(value: string): void {
        this.searchQuery.set(value);
    }

    updateAddPetCommand(value: string): void {
        this.addPetCommand.set(value);
        this.addPetError.set(null);
    }

    updateThemeMode(value: unknown): void {
        this.theme.setMode(value);
    }

    updateLanguage(value: unknown): void {
        this.language.setLanguage(value);
    }

    private updateRunningPetControls(
        runningPetControls: PetManagerState['runningPetControls'],
    ): void {
        this.state.update((state) => {
            if (state === null) {
                return null;
            }

            return {
                ...state,
                runningPetControls,
                view: {
                    ...state.view,
                    regions: state.view.regions.map((region) =>
                        region.kind === 'menu-bar'
                            ? {
                                  ...region,
                                  id: runningPetControls.menu.id,
                                  items: runningPetControls.menu.items,
                              }
                            : region,
                    ),
                },
            };
        });
    }
}

function waitForOverlayTransition(): Promise<void> {
    return firstValueFrom(
        timer(overlayTransitionDelayMs).pipe(map(() => undefined)),
    );
}

function createAddPetErrorMessage(error: unknown): string {
    if (
        error instanceof Error &&
        error.message === 'pet-manager.invalid-add-pet-command'
    ) {
        return $localize`:@@petManagerInvalidAddPetCommand:Enter a pet id or a command like npx codex-pets add eris.`;
    }

    return error instanceof Error
        ? error.message
        : $localize`:@@petManagerAddPetFallbackError:Could not add pet.`;
}
