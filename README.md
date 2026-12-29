# Velvet photo booth (Vercel version)

The booth (`/booth/`), the host dashboard (`/host`) and the private guest pages behind each QR code (`/p/...`).

## Put it online

1. In Vercel: **Add New > Project**, and import this repository. Leave the build settings alone. Before you deploy, add an environment variable `INVITE_CODE` with a long made-up value. Only people who know it can create a host account.
2. Open the project's **Storage** tab. Create a **Blob** store with **private** access, and a **Neon** Postgres database. Connect both to this project.
3. Also add an environment variable `CRON_SECRET` with another long made-up value. It protects the nightly clean-up.
4. **Deployments > ... > Redeploy**, so the new settings are used. Until everything is there, the site says what is missing.
5. Open your address, choose **Create an account** and use your invite code. Create an event, choose **Connect a booth**, and type the code in the booth's Setup.

The database tables are created on the first visit. Tables, files and accounts are not removed when you redeploy.

## Settings

| Name | What it does |
| --- | --- |
| `INVITE_CODE` | Needed to create a host account |
| `CRON_SECRET` | Protects the nightly deletion of expired files |
| `MAX_GB_PER_HOST` | Online space for each host. 0.9 unless you change it; raise it if your Vercel plan has more storage |

## Cameras

Choose one in the booth under **Setup > Camera**.

| Camera | How it connects | Where it works |
| --- | --- | --- |
| Built-in or USB webcam | Appears in the list | Everywhere; iPads need USB-C and iPadOS 17 |
| Anything with HDMI out | HDMI into a USB capture card, which appears in the list | Everywhere; iPads need USB-C and iPadOS 17 |
| Canon, Nikon, Sony and other DSLR or mirrorless cameras with USB remote control | **Connect a DSLR**: live view, the real shutter, full-size photos, ISO and aperture | Chrome, Edge or Brave on a computer |

USB control uses [web-gphoto2](https://github.com/GoogleChromeLabs/web-gphoto2) (LGPL, in `booth/tether/`). It needs the two `Cross-Origin-*` headers in `vercel.json`. macOS: close Photos and Image Capture first. Windows: install the WinUSB driver for the camera with Zadig. Set the camera to JPEG.

## Event themes

Choose one in the booth under **Setup > Theme**: Mayun, Dholki, Mehndi, Nikkah, Barat, Walima, Mangni, Eid, Basant or Independence Day. A theme sets the curtain, print frame, filter, overlay and wording, and adds its own backdrop and stickers. Guests can still change their print. An event name, logo or frame of your own is kept. To add or change a theme, edit `booth/themes.js`.

## Pictures

The backdrops, props and demo guests are 3D renders made for this booth. `art/` has the Blender scripts (`pip install bpy`), which light them with CC0 panoramas from Poly Haven placed in `art/hdri/`. `art/desi.py` makes the theme backdrops.

## On your own computer

`npm install`, then `npm run dev` (nothing is kept). With that running, `npm test` runs the server checks, and `node test/visit.cjs` does a full visit in a browser (needs Playwright). `node test/cameras.cjs desk`, `phone` and `usb` check the cameras with pretend ones, and `node test/themes.cjs` checks the themes. Run one `npm run dev` per folder at a time.
