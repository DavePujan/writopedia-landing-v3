# Working with Unity

## Find the web project for the active scene

Open the scene in Unity and select the GameObject with the **Needle Engine** component (`ExportInfo`). Its **Project Folder** identifies the web project used for this scene. Use that folder when checking dependencies or logs. [Unity setup walkthrough](https://engine.needle.tools/docs/unity/getting-started)

- **Unity side.** Scenes, prefabs and component settings live in Unity assets. The Needle Engine Unity package supplies the exporter, editor controls and built-in components.
- **Web side.** The exporter can create a web project from a template, install dependencies and export the scene as glTF/GLB. The browser runs the TypeScript components. A persistent web project can contain authored scripts and configuration. A path such as `Library/Needle/Sample` is temporary and can be regenerated. Keep custom scripts in a project-owned npmdef or a persistent web project.
- **Connection.** The Unity package manages the web project's Needle Engine runtime dependency. The scene's **Dependencies** list connects additional npm packages to that web project through Unity assets called **NPM Definitions** (`.npmdef`). The exporter uses these dependencies to wire up component registration.

## Use components from Needle Engine Samples in your own scene

1. In Unity, open **Needle Engine → Explore Samples** and click **Install Samples** if prompted. This installs the **Needle Engine Samples** Unity package. Choose a sample and click **Open Scene**, then press **Play** to preview the supplied setup.
2. To reuse a feature, inspect the working sample scene's **Needle Engine → Dependencies** list. Find the NPM Definition assets that supply the components you want, including any shared dependencies. Opening a sample copies its scene into `Assets/`. Copying a prefab or GameObject into another scene carries its component settings, but the destination web project also needs the TypeScript implementations.
3. Open the destination scene. Drag the required `.npmdef` assets from the installed Samples package into its **Needle Engine → Dependencies** list if missing. Save the scene.
4. In the Inspector, open the **⋮** menu on the **Needle Engine component header** and choose **Needle Engine → Web Project → Install Dependencies**. Wait for installation to finish, export the destination scene and press **Play**. Verify the feature in the browser.

The same dependency workflow applies to a reusable npmdef from your own Unity assets or another Unity package. For new components, keep project-specific TypeScript in a persistent web project's `src/` folder. Use an npmdef when several projects need to share the implementation.

## “Unknown components in scene” or “dependencies failed to load”

1. For sample components, compare the affected scene's Dependencies list with the working sample scene as described above. Check which package supplies each missing component.
2. Install or reinstall the web project dependencies from the Needle Engine inspector after changing the list. Save and export the scene, then reload the preview. Verify that the components load and the scene works. A package appearing in `package.json` alone establishes neither successful installation nor registration.
3. If the npmdef is already listed and generated registration imports the package, inspect the **first browser console error** after reload. A module that fails to load or parse can prevent multiple components from registering. Capture the failing URL, line and stack, and check the Unity Console for install or export errors. Adding another import to `main.ts` or editing generated registration cannot repair a failed dependency load.
4. If the editor is inaccessible, tell the user exactly which scene, inspector field and npmdef to check. Ask for the Dependencies list or first console error before claiming a cause or a successful fix.

## After changing Needle Engine versions

For an upgrade or downgrade of a Unity project, select the intended **Needle Engine Unity package** in Unity Package Manager. The Unity Plugin version shown in the inspector comes from this package. Editing `@needle-tools/engine` in the web project's manifest cannot change that inspector value.

Let Unity finish importing, then open the Needle Engine component's **⋮ → Needle Engine → Web Project → Install Dependencies** menu. Export again and reload the preview. Verify both the Unity package version and the resolved web runtime in the active project's `node_modules/@needle-tools/engine/package.json`. If the running preview still serves the previous installation, restart the local server and reload. A server restart alone does not install dependencies.

## Report a reproducible bug

Open the affected scene and choose **Needle Engine → Report a Bug → Create Bug Report (from current scene)**. Review the generated report before sharing it. Ask for help on the [Needle forum](https://forum.needle.tools) or [Needle Discord](https://discord.needle.tools). For a reproducible bug, you can also open a [support issue](https://github.com/needle-tools/needle-engine-support/issues). Include the smallest reproduction steps, expected and observed behavior, Unity/exporter/web runtime versions, browser, and first relevant Unity or browser error. For sample issues, name the scene and list its npmdef dependencies.

If support needs logs, a signed-in user can run `npx needle-cloud send-logs` and include the returned reference ID. This uploads recent CLI and editor logs. [Debugging and log sharing](https://engine.needle.tools/docs/how-to-guides/debugging#send-logs-for-support)
