import type { PetWindowPointerPosition } from '@codex-pets-desktop/pet-shared';

export function readPetWindowPointerPosition(
    value: unknown,
): PetWindowPointerPosition | null {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('screenX' in value) ||
        !('screenY' in value) ||
        typeof value.screenX !== 'number' ||
        typeof value.screenY !== 'number' ||
        !Number.isFinite(value.screenX) ||
        !Number.isFinite(value.screenY)
    ) {
        return null;
    }

    return {
        screenX: value.screenX,
        screenY: value.screenY,
    };
}
