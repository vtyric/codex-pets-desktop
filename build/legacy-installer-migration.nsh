# TEMPORARY WINDOWS INSTALLER MIGRATION
#
# Older installers can report that Codex Pets Desktop is running even when no
# process exists. The new installer cannot repair the already-installed
# uninstaller executable, so updates bypass that legacy uninstaller while this
# temporary migration remains included.
#
# Remove this file, its include, and the macro call after the upstream
# uninstaller path has been verified to work for supported installations.

!macro bypassLegacyUninstallerBeforeUpdate
    StrCpy $R3 ""

    ${If} $installMode == "all"
        ReadRegStr $R3 HKLM "${UNINSTALL_REGISTRY_KEY}" "UninstallString"

        ${If} $R3 != ""
            DetailPrint "Bypassing the legacy uninstaller during update."
            DeleteRegValue HKLM "${INSTALL_REGISTRY_KEY}" \
                "LegacyInstallerMigrationV1"
            DeleteRegValue HKLM "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
            DeleteRegValue HKLM "${UNINSTALL_REGISTRY_KEY}" \
                "QuietUninstallString"
        ${EndIf}
    ${Else}
        ReadRegStr $R3 HKCU "${UNINSTALL_REGISTRY_KEY}" "UninstallString"

        ${If} $R3 != ""
            DetailPrint "Bypassing the legacy uninstaller during update."
            DeleteRegValue HKCU "${INSTALL_REGISTRY_KEY}" \
                "LegacyInstallerMigrationV1"
            DeleteRegValue HKCU "${UNINSTALL_REGISTRY_KEY}" "UninstallString"
            DeleteRegValue HKCU "${UNINSTALL_REGISTRY_KEY}" \
                "QuietUninstallString"
        ${EndIf}
    ${EndIf}
!macroend
