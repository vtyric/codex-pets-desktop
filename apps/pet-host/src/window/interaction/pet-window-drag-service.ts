import type { PetWindowPointerPosition } from '@codex-pets-desktop/pet-shared';
import type { Rectangle, WebContents } from 'electron';
import { PetWindowController } from '../pet-window-controller';
import { readPetWindowPointerPosition } from './pet-window-pointer-position';

interface PetWindowDragServiceDependencies {
    petWindowController: PetWindowController;
}

interface PetWindowDragSession {
    initialBounds: Rectangle;
    pointer: PetWindowPointerPosition;
    sender: WebContents;
}

export class PetWindowDragService {
    private session: PetWindowDragSession | null = null;

    constructor(
        private readonly dependencies: PetWindowDragServiceDependencies,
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
    }

    update(sender: WebContents, value: unknown): void {
        const position = readPetWindowPointerPosition(value);
        const session = this.session;
        const petWindow = this.dependencies.petWindowController.getWindow();

        if (
            position === null ||
            session === null ||
            session.sender !== sender ||
            petWindow === null ||
            petWindow.isDestroyed() ||
            petWindow.webContents !== sender
        ) {
            return;
        }

        petWindow.setContentBounds(
            {
                ...session.initialBounds,
                x:
                    session.initialBounds.x +
                    position.screenX -
                    session.pointer.screenX,
                y:
                    session.initialBounds.y +
                    position.screenY -
                    session.pointer.screenY,
            },
            false,
        );
    }

    end(sender: WebContents): void {
        if (this.session?.sender !== sender) {
            return;
        }

        this.session = null;
        this.dependencies.petWindowController.keepInVisibleWorkArea();
    }
}
