import type {
    PetWindowPointerPosition,
    PetWindowSize,
} from '@codex-pets-desktop/pet-shared';
import type { Rectangle, WebContents } from 'electron';
import { readPetWindowPointerPosition } from './interaction/pet-window-pointer-position';
import { PetWindowController } from './pet-window-controller';
import { PetWindowSizeService } from './pet-window-size-service';

interface PetWindowResizeServiceDependencies {
    petWindowController: PetWindowController;
    petWindowSizeService: PetWindowSizeService;
}

interface PetWindowResizeSession {
    initialBounds: Rectangle;
    pointer: PetWindowPointerPosition;
    sender: WebContents;
}

export class PetWindowResizeService {
    private session: PetWindowResizeSession | null = null;

    constructor(
        private readonly dependencies: PetWindowResizeServiceDependencies,
    ) {}

    start(sender: WebContents, value: unknown): void {
        const position = readPetWindowPointerPosition(value);
        const petWindow = this.dependencies.petWindowController.getWindow();

        if (
            position === null ||
            petWindow === null ||
            petWindow.isDestroyed() ||
            petWindow.webContents !== sender
        ) {
            return;
        }

        this.session = {
            initialBounds: petWindow.getContentBounds(),
            pointer: position,
            sender,
        };
        this.dependencies.petWindowController.startResize();
    }

    update(sender: WebContents, value: unknown): void {
        const position = readPetWindowPointerPosition(value);

        if (position === null) {
            return;
        }

        this.applyPosition(sender, position);
    }

    end(sender: WebContents): void {
        if (this.session?.sender === sender) {
            this.session = null;
            this.dependencies.petWindowController.finishResize();
        }
    }

    private applyPosition(
        sender: WebContents,
        position: PetWindowPointerPosition,
    ): void {
        const session = this.session;
        const petWindow = this.dependencies.petWindowController.getWindow();

        if (
            session === null ||
            session.sender !== sender ||
            petWindow === null ||
            petWindow.isDestroyed() ||
            petWindow.webContents !== sender
        ) {
            return;
        }

        const size =
            this.dependencies.petWindowSizeService.resizeFromBottomRight(
                session.initialBounds,
                {
                    width: position.screenX - session.pointer.screenX,
                    height: position.screenY - session.pointer.screenY,
                },
            );

        petWindow.setContentBounds(
            createResizedBounds(session.initialBounds, size),
            false,
        );
    }
}

function createResizedBounds(
    initialBounds: Rectangle,
    size: PetWindowSize,
): Rectangle {
    return {
        ...initialBounds,
        width: size.width,
        height: size.height,
    };
}
