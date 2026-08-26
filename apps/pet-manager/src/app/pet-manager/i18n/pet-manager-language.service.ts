import { Injectable, signal } from '@angular/core';
import {
    petManagerDefaultLanguage,
    petManagerLanguageOptions,
    petManagerLanguageStorageKey,
} from './pet-manager-language.constants';
import type { PetManagerLanguageCode } from './pet-manager-language.types';

@Injectable()
export class PetManagerLanguageService {
    readonly options = petManagerLanguageOptions;
    readonly code = signal<PetManagerLanguageCode>(this.readStoredLanguage());

    constructor() {
        this.applyLanguage(this.code());
    }

    setLanguage(value: unknown): void {
        if (!isPetManagerLanguageCode(value) || this.code() === value) {
            return;
        }

        this.code.set(value);
        localStorage.setItem(petManagerLanguageStorageKey, value);
        this.applyLanguage(value);
        window.location.reload();
    }

    private readStoredLanguage(): PetManagerLanguageCode {
        const storedValue = localStorage.getItem(petManagerLanguageStorageKey);

        return isPetManagerLanguageCode(storedValue)
            ? storedValue
            : petManagerDefaultLanguage;
    }

    private applyLanguage(code: PetManagerLanguageCode): void {
        document.documentElement.lang = code;
    }
}

function isPetManagerLanguageCode(
    value: unknown,
): value is PetManagerLanguageCode {
    return petManagerLanguageOptions.some((option) => option.code === value);
}
