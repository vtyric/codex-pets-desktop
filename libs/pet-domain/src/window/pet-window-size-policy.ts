import type { PetWindowResizeDelta, PetWindowSize } from './window-types';

const atlasCellWidth = 192;
const atlasCellHeight = 208;
const defaultPetWindowWidth = 113;
const minPetWindowWidth = 80;
const maxPetWindowWidth = 240;

export class PetWindowSizePolicy {
    getDefaultSize(): PetWindowSize {
        return this.createSize(defaultPetWindowWidth);
    }

    getAspectRatio(): number {
        return atlasCellWidth / atlasCellHeight;
    }

    getMinimumSize(): PetWindowSize {
        return this.createSize(minPetWindowWidth);
    }

    getMaximumSize(): PetWindowSize {
        return this.createSize(maxPetWindowWidth);
    }

    clampSize(size: PetWindowSize): PetWindowSize {
        return this.createSize(this.clampWidth(size.width));
    }

    resizeFromBottomRight(
        initialSize: PetWindowSize,
        delta: PetWindowResizeDelta,
    ): PetWindowSize {
        const widthDeltaFromHeight = delta.height * this.getAspectRatio();
        const widthDelta =
            Math.abs(delta.width) >= Math.abs(widthDeltaFromHeight)
                ? delta.width
                : widthDeltaFromHeight;

        return this.createSize(
            this.clampWidth(Math.round(initialSize.width + widthDelta)),
        );
    }

    private createSize(width: number): PetWindowSize {
        return {
            width,
            height: Math.ceil((width * atlasCellHeight) / atlasCellWidth),
        };
    }

    private clampWidth(width: number): number {
        return Math.min(Math.max(width, minPetWindowWidth), maxPetWindowWidth);
    }
}
