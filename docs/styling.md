# Styling

The project uses SCSS for all layout and styling.

Inline styles are not allowed.

Hardcoded design values are not allowed in component SCSS.

Shared values must live in SCSS variables.

## SCSS variables path

Shared SCSS files live here:

```text
apps/pet-overlay/src/styles
apps/pet-manager/src/styles
```

Base files:

```text
apps/pet-overlay/src/styles
├── _variables.scss
└── _z-index.scss
```

## Nx Angular setup

Angular app project files can include their shared styles path in the build
target when the builder supports it. Otherwise component styles must import the
shared SCSS file by a relative path.

```json
{
    "targets": {
        "build": {
            "options": {
                "stylePreprocessorOptions": {
                    "includePaths": ["apps/<app-name>/src/styles"]
                }
            }
        }
    }
}
```

After this, component SCSS files can import shared files without relative paths.

```scss
@use 'variables' as *;
@use 'z-index' as *;
```

## Variables

Use variables for:

– colors

– sizes

– spacing

– radius

– z-index

– shadows

– animation durations

– breakpoints

`pet-manager` initially mirrors `prefers-color-scheme`. Once the user selects
light or dark mode, that choice is persisted independently from the language
preference and restored across renderer reloads. PrimeNG dark mode is controlled
by the `app-dark` class.

Example:

```scss
$color-background-transparent: transparent;
$color-ui-surface: rgba(24, 24, 27, 0.92);
$color-ui-text: #f4f4f5;

$spacing-sm: 8px;
$spacing-md: 12px;
$spacing-lg: 16px;

$radius-md: 10px;

$pet-window-width: 320px;
$pet-window-height: 360px;
$pet-size-md: 7.04rem;

$transition-base: 180ms ease;
```

## Component rule

Do not write this:

```scss
.pet {
    width: 160px;
    height: 160px;
    border-radius: 10px;
}
```

Write this:

```scss
@use 'variables' as *;

.pet {
    width: $pet-size-md;
    height: $pet-size-md;
    border-radius: $radius-md;
}
```

## Pet pointer interactions

Do not use `-webkit-app-region` in `pet-overlay`. Electron drag regions consume
pointer events and conflict with the resize handle after Windows window
hide/show cycles.

Drag and resize surfaces use Angular pointer directives. Renderer code reports
typed screen coordinates through preload IPC; only `pet-host` changes native
window bounds.

## File placement

Global SCSS files live in:

```text
apps/pet-overlay/src/styles
```

Component SCSS files live next to the component.

```text
pet-view
├── pet-view.component.ts
├── pet-view.component.html
└── pet-view.component.scss
```

## Requirement

Every new visual value must be added to the shared SCSS layer first.

Components must use shared SCSS variables instead of local hardcoded design values.

## Pet manager scrolling

The `pet-manager` page and Angular root elements are fixed to the native window
height and must not own page scrolling. The installed-pets list owns vertical
scrolling and consumes the remaining shell height, while the toolbar, actions,
add form, and search remain visible.
