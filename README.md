# AI Phone

A dependency-free, mobile-first browser prototype of a future AI smartphone assistant. After GitHub Pages deployment completes, open the project’s Pages URL over HTTPS. To run locally, serve this directory over HTTPS (or localhost) and open `index.html`. Camera, screen sharing, and speech recognition require browser support and user permission. Chrome on Android is recommended; speech recognition availability varies by browser.

## Working in this prototype

- Tap the microphone to start/stop browser speech recognition, choose English or Somali, and say “Hello” to get a spoken greeting. Speech recognition is user-initiated—not an always-on wake-word service. Typed messages are also supported.
- Use speech synthesis for replies, open TikTok/YouTube through app links on Android or their websites elsewhere, and search YouTube videos.
- Prepare calls to typed or spoken phone numbers. The phone dialer opens only after confirmation; contact lookup is not available.
- Open a local camera preview or start screen sharing after selecting a screen in the browser’s permission prompt. Stop sharing by closing the preview or using the browser’s own sharing controls.

## Not implemented

The camera preview and shared screen are **not analyzed**. Object/person/text recognition, visual question answering, and video, website, or app understanding require a connected vision/multimodal AI API and a secure backend. No image or screen data is uploaded by this prototype.

Browser pages cannot reliably run a permanent “Hello” wake word, control calls or contacts, or open arbitrary installed Android apps. Those features need a native Android app/OS integration, with Android permissions, background audio services, intent handling, and user consent. Video downloading is not implemented; any future implementation must respect the video owner’s and platform’s permissions and technical restrictions.
