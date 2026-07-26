import type { PetAnimationFrame } from '../animation/pet-animation-frame';
import type { PetSpriteVersion } from '../runtime/pet-types';

const atlasColumnCount = 8;
const atlasRowCountByVersion = {
    1: 9,
    2: 11,
} as const satisfies Record<PetSpriteVersion, number>;

export class PetSpriteAtlas {
    private readonly rowCount: number;

    constructor(spriteVersion: PetSpriteVersion = 1) {
        this.rowCount = atlasRowCountByVersion[spriteVersion];
    }

    getBackgroundSize(): string {
        return `${atlasColumnCount * 100}% ${this.rowCount * 100}%`;
    }

    getBackgroundPosition(frame: PetAnimationFrame): string {
        const columnPosition =
            (frame.frameIndex / (atlasColumnCount - 1)) * 100;
        const rowPosition = (frame.rowIndex / (this.rowCount - 1)) * 100;

        return `${columnPosition}% ${rowPosition}%`;
    }
}
