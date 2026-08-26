import {
    PET_VISIBILITY_CHANGED_CHANNEL,
    type PetVisibilityChangedEvent,
} from '@codex-pets-desktop/pet-shared';
import type { Subscription } from 'rxjs';
import { PetManagerViewService } from '../pet-manager/view/pet-manager-view-service';
import { PetManagerWindowController } from '../window/pet-manager-window-controller';
import { PetWindowController } from '../window/pet-window-controller';

interface PetWindowVisibilityIpcBridgeDependencies {
    petManagerViewService: PetManagerViewService;
    petManagerWindowController: PetManagerWindowController;
    petWindowController: PetWindowController;
}

export class PetWindowVisibilityIpcBridge {
    private subscription: Subscription | null = null;

    constructor(
        private readonly dependencies: PetWindowVisibilityIpcBridgeDependencies,
    ) {}

    start(): void {
        if (this.subscription !== null) {
            return;
        }

        this.subscription =
            this.dependencies.petWindowController.visibilityChanges$
                .pipe()
                .subscribe((isVisible) => {
                    const managerWindow =
                        this.dependencies.petManagerWindowController.getWindow();

                    if (
                        managerWindow === null ||
                        managerWindow.isDestroyed() ||
                        managerWindow.webContents.isDestroyed()
                    ) {
                        return;
                    }

                    const event: PetVisibilityChangedEvent = {
                        isVisible,
                        runningPetControls:
                            this.dependencies.petManagerViewService.createRunningPetControls(
                                isVisible,
                                this.dependencies.petWindowController.isPetAvailable(),
                            ),
                    };
                    managerWindow.webContents.send(
                        PET_VISIBILITY_CHANGED_CHANNEL,
                        event,
                    );
                });
    }

    stop(): void {
        this.subscription?.unsubscribe();
        this.subscription = null;
    }
}
