# Web Reader Plugin Installation

## Chrome

1.  Open Chrome and navigate to `chrome://extensions`.
2.  Toggle **Developer mode** in the top right corner.
3.  Click the **Load unpacked** button.
4.  Select the `chrome` directory from this project folder.
5.  The extension is now installed and will appear in your toolbar.

## Safari

1.  Open Safari and ensure the **Develop** menu is visible.
    *   If not, go to **Settings > Advanced** and check "Show features for web developers".
2.  In the menu bar, go to **Develop > Allow Unsigned Extensions**.
3.  OPEN the `safari` directory to access the source files.
4.  **Option A (Temporary)**: You can use Xcode's "Safari Web Extension Converter" to wrap this folder if you wish to deploy it.
5.  **Option B (Development)**: Since this is a raw source folder, standard Safari loading often requires building an app wrapper via Xcode.
    *   Open Terminal.
    *   Run `xcrun safari-web-extension-converter /absolute/path/to/safari`.
    *   This will create an Xcode project. Open it and run the app to install the extension.
