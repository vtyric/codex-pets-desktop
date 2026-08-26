import type { PetWindowPointerPosition } from '@codex-pets-desktop/pet-shared';

export function canStartPetPointerGesture(event: PointerEvent): boolean {
    return (
        event.isPrimary && (event.pointerType !== 'mouse' || event.button === 0)
    );
}

export function readPetPointerPosition(
    event: PointerEvent,
): PetWindowPointerPosition {
    return {
        screenX: event.screenX,
        screenY: event.screenY,
    };
}
