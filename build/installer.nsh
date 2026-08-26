!include "legacy-installer-migration.nsh"

!macro customInit
    ${IfNot} ${Silent}
    ${AndIfNot} ${isUpdated}
    ${AndIfNot} ${UAC_IsInnerInstance}
        ${If} $hasPerUserInstallation == "1"
        ${OrIf} $hasPerMachineInstallation == "1"
            MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON1 \
                "${PRODUCT_NAME} is already installed.$\r$\n$\r$\nUpdate to version ${VERSION}?" \
                IDYES continueUpdate
            Quit

            continueUpdate:
        ${EndIf}
    ${EndIf}
!macroend

!macro customCheckAppRunning
    checkCodexPetsProcess:
    nsExec::ExecToStack `"$PowerShellPath" -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "if (Get-CimInstance Win32_Process | Where-Object { [string]::Equals($$_.ExecutablePath, '$INSTDIR\${APP_EXECUTABLE_FILENAME}', [System.StringComparison]::OrdinalIgnoreCase) }) { exit 1 }; exit 0"`
    Pop $R0
    Pop $R1

    ${If} $R0 == 1
        ${IfNot} ${Silent}
            MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" \
                IDOK stopCodexPetsProcess
            Quit
        ${EndIf}

        stopCodexPetsProcess:
        nsExec::ExecToStack `"$PowerShellPath" -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { [string]::Equals($$_.ExecutablePath, '$INSTDIR\${APP_EXECUTABLE_FILENAME}', [System.StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $$_.ProcessId -Force }; Start-Sleep -Milliseconds 500; if (Get-CimInstance Win32_Process | Where-Object { [string]::Equals($$_.ExecutablePath, '$INSTDIR\${APP_EXECUTABLE_FILENAME}', [System.StringComparison]::OrdinalIgnoreCase) }) { exit 1 }; exit 0"`
        Pop $R0
        Pop $R1

        ${If} $R0 == 1
            MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" \
                IDRETRY checkCodexPetsProcess
            Quit
        ${EndIf}
    ${ElseIf} $R0 != 0
        DetailPrint "Unable to inspect the running application, PowerShell exit code: $R0"
    ${EndIf}

    !ifndef BUILD_UNINSTALLER
        ${If} $R0 == 0
            !insertmacro bypassLegacyUninstallerBeforeUpdate
        ${EndIf}
    !endif
!macroend
