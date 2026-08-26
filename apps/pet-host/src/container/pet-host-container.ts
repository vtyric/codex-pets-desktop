import {
    InjectionMode,
    asClass,
    asFunction,
    asValue,
    createContainer,
    type AwilixContainer,
} from 'awilix';
import { app } from 'electron';
import { join } from 'node:path';
import { PetApplicationLifecycleService } from '../application/pet-application-lifecycle-service';
import { PetHostApplication } from '../application/pet-host-application';
import { PetLoginItemService } from '../application/pet-login-item-service';
import { PetActionIpcBridge } from '../ipc/pet-action-ipc-bridge';
import { PetIpcService } from '../ipc/pet-ipc-service';
import { PetManagerIpcService } from '../ipc/pet-manager-ipc-service';
import { PetWindowVisibilityIpcBridge } from '../ipc/pet-window-visibility-ipc-bridge';
import { PetActionEvents } from '../pet/pet-action-events';
import { PetAssetProtocolService } from '../pet/pet-asset-protocol';
import { PetStore } from '../pet/pet-store';
import { PetManagerCatalogService } from '../pet-manager/catalog/pet-manager-catalog-service';
import { PetManagerAddPetService } from '../pet-manager/commands/pet-manager-add-pet-service';
import { PetManagerPetCommandService } from '../pet-manager/commands/pet-manager-pet-command-service';
import { PetManagerStateBuilderService } from '../pet-manager/state/pet-manager-state-builder-service';
import { PetManagerStateService } from '../pet-manager/state/pet-manager-state-service';
import { PetManagerViewService } from '../pet-manager/view/pet-manager-view-service';
import { PetManagerWindowController } from '../window/pet-manager-window-controller';
import { PetWindowActionController } from '../window/pet-window-action-controller';
import { PetWindowCaptureProtectionService } from '../window/pet-window-capture-protection-service';
import { PetWindowController } from '../window/pet-window-controller';
import { PetWindowDragService } from '../window/interaction/pet-window-drag-service';
import { PetWindowResizeService } from '../window/pet-window-resize-service';
import { PetWindowSizeService } from '../window/pet-window-size-service';
import {
    petHostBuildPaths,
    petHostEnvironmentVariables,
    petHostSystemPaths,
} from './pet-host-container.constants';

interface PetHostCradle {
    managerDevServerUrl: string | undefined;
    managerIndexPath: string;
    overlayDevServerUrl: string | undefined;
    overlayIndexPath: string;
    petApplicationLifecycleService: PetApplicationLifecycleService;
    petActionEvents: PetActionEvents;
    petActionIpcBridge: PetActionIpcBridge;
    petAssetProtocolService: PetAssetProtocolService;
    petHostApplication: PetHostApplication;
    petIpcService: PetIpcService;
    petLoginItemService: PetLoginItemService;
    petManagerAddPetService: PetManagerAddPetService;
    petManagerCatalogService: PetManagerCatalogService;
    petManagerIpcService: PetManagerIpcService;
    petManagerPetCommandService: PetManagerPetCommandService;
    petManagerStateBuilderService: PetManagerStateBuilderService;
    petManagerStateService: PetManagerStateService;
    petManagerViewService: PetManagerViewService;
    petManagerWindowController: PetManagerWindowController;
    petStore: PetStore;
    petWindowActionController: PetWindowActionController;
    petWindowCaptureProtectionService: PetWindowCaptureProtectionService;
    petWindowController: PetWindowController;
    petWindowDragService: PetWindowDragService;
    petWindowResizeService: PetWindowResizeService;
    petWindowSizeService: PetWindowSizeService;
    petWindowVisibilityIpcBridge: PetWindowVisibilityIpcBridge;
    preloadPath: string;
    userDataPath: string;
}

export function createPetHostContainer(): AwilixContainer<PetHostCradle> {
    const container = createContainer<PetHostCradle>({
        injectionMode: InjectionMode.PROXY,
    });

    container.register({
        managerDevServerUrl: asValue(
            process.env[petHostEnvironmentVariables.managerDevServerUrl],
        ),
        managerIndexPath: asValue(
            join(__dirname, petHostBuildPaths.managerIndex),
        ),
        overlayDevServerUrl: asValue(
            process.env[petHostEnvironmentVariables.overlayDevServerUrl],
        ),
        overlayIndexPath: asValue(
            join(__dirname, petHostBuildPaths.overlayIndex),
        ),
        petApplicationLifecycleService: asClass(
            PetApplicationLifecycleService,
        ).singleton(),
        petActionEvents: asClass(PetActionEvents).singleton(),
        petActionIpcBridge: asClass(PetActionIpcBridge).singleton(),
        petAssetProtocolService: asClass(PetAssetProtocolService).singleton(),
        petHostApplication: asClass(PetHostApplication).singleton(),
        petIpcService: asClass(PetIpcService).singleton(),
        petLoginItemService: asClass(PetLoginItemService).singleton(),
        petManagerAddPetService: asClass(PetManagerAddPetService).singleton(),
        petManagerCatalogService: asClass(PetManagerCatalogService).singleton(),
        petManagerIpcService: asClass(PetManagerIpcService).singleton(),
        petManagerPetCommandService: asClass(
            PetManagerPetCommandService,
        ).singleton(),
        petManagerStateBuilderService: asClass(
            PetManagerStateBuilderService,
        ).singleton(),
        petManagerStateService: asClass(PetManagerStateService).singleton(),
        petManagerViewService: asClass(PetManagerViewService).singleton(),
        petManagerWindowController: asFunction(
            ({
                managerDevServerUrl,
                managerIndexPath,
                petApplicationLifecycleService,
                preloadPath,
            }) =>
                new PetManagerWindowController({
                    managerDevServerUrl,
                    managerIndexPath,
                    preloadPath,
                    quitApplication: () =>
                        petApplicationLifecycleService.quit(),
                }),
        ).singleton(),
        petStore: asFunction(
            ({ petAssetProtocolService, userDataPath }) =>
                new PetStore(userDataPath, petAssetProtocolService),
        ).singleton(),
        petWindowActionController: asClass(
            PetWindowActionController,
        ).singleton(),
        petWindowCaptureProtectionService: asClass(
            PetWindowCaptureProtectionService,
        ).singleton(),
        petWindowController: asFunction(
            ({
                petActionEvents,
                petWindowActionController,
                petWindowCaptureProtectionService,
                petWindowSizeService,
                preloadPath,
            }) =>
                new PetWindowController({
                    actionController: petWindowActionController,
                    actionEvents: petActionEvents,
                    captureProtection: petWindowCaptureProtectionService,
                    preloadPath,
                    sizeService: petWindowSizeService,
                }),
        ).singleton(),
        petWindowDragService: asClass(PetWindowDragService).singleton(),
        petWindowResizeService: asClass(PetWindowResizeService).singleton(),
        petWindowSizeService: asClass(PetWindowSizeService).singleton(),
        petWindowVisibilityIpcBridge: asClass(
            PetWindowVisibilityIpcBridge,
        ).singleton(),
        preloadPath: asValue(join(__dirname, petHostBuildPaths.preload)),
        userDataPath: asValue(app.getPath(petHostSystemPaths.userData)),
    });

    return container;
}
