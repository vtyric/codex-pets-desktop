import { ipcMain } from 'electron';
import {
    PET_DRAG_END_CHANNEL,
    PET_DRAG_START_CHANNEL,
    PET_DRAG_UPDATE_CHANNEL,
    PET_GET_STATE_CHANNEL,
    PET_RESIZE_END_CHANNEL,
    PET_RESIZE_START_CHANNEL,
    PET_RESIZE_UPDATE_CHANNEL,
} from '@codex-pets-desktop/pet-shared';
import { PetStore } from '../pet/pet-store';
import { PetWindowDragService } from '../window/interaction/pet-window-drag-service';
import { PetWindowResizeService } from '../window/pet-window-resize-service';

interface PetIpcServiceDependencies {
    petStore: PetStore;
    petWindowDragService: PetWindowDragService;
    petWindowResizeService: PetWindowResizeService;
}

export class PetIpcService {
    constructor(private readonly dependencies: PetIpcServiceDependencies) {}

    registerHandlers(): void {
        ipcMain.handle(PET_GET_STATE_CHANNEL, async () => {
            return this.dependencies.petStore.getActivePetState().catch(() => {
                return null;
            });
        });
        ipcMain.on(PET_DRAG_START_CHANNEL, (event, value: unknown) => {
            this.dependencies.petWindowDragService.start(event.sender, value);
        });
        ipcMain.on(PET_DRAG_UPDATE_CHANNEL, (event, value: unknown) => {
            this.dependencies.petWindowDragService.update(event.sender, value);
        });
        ipcMain.on(PET_DRAG_END_CHANNEL, (event) => {
            this.dependencies.petWindowDragService.end(event.sender);
        });
        ipcMain.on(PET_RESIZE_START_CHANNEL, (event, value: unknown) => {
            this.dependencies.petWindowResizeService.start(event.sender, value);
        });
        ipcMain.on(PET_RESIZE_UPDATE_CHANNEL, (event, value: unknown) => {
            this.dependencies.petWindowResizeService.update(
                event.sender,
                value,
            );
        });
        ipcMain.on(PET_RESIZE_END_CHANNEL, (event) => {
            this.dependencies.petWindowResizeService.end(event.sender);
        });
    }
}
