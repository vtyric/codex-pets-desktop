import type { PetAnimationFrame } from '../animation/pet-animation-frame';
import { PetAnimationPlayer } from '../animation/pet-animation-player';
import type { PetAction, PetSpriteVersion } from '../runtime/pet-types';
import { PetSpriteAtlas } from './pet-sprite-atlas';

export class PetSprite {
    private readonly animationPlayer: PetAnimationPlayer;
    private readonly atlas: PetSpriteAtlas;

    constructor(
        readonly action: PetAction,
        spriteVersion: PetSpriteVersion = 1,
    ) {
        this.animationPlayer = new PetAnimationPlayer(action);
        this.atlas = new PetSpriteAtlas(spriteVersion);
    }

    getAnimationFrame(frameIndex: number): PetAnimationFrame {
        return this.animationPlayer.getFrame(frameIndex);
    }

    getBackgroundPosition(frameIndex: number): string {
        return this.atlas.getBackgroundPosition(
            this.getAnimationFrame(frameIndex),
        );
    }

    getBackgroundSize(): string {
        return this.atlas.getBackgroundSize();
    }
}
