<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/tracer-logo-on-dark.svg">
    <img src="assets/brand/tracer-logo.svg" alt="Tracer" width="300">
  </picture>
</p>

<p align="center"><b>From reference photo to clean stencil in a minute.</b><br>Free, no account, and your photos never leave your device.</p>

<p align="center">
  <a href="https://amancollective.github.io/tracer/"><b>Open Tracer</b></a> ·
  <a href="#use-it">Use it</a> ·
  <a href="#printing-at-true-size">Printing at true size</a> ·
  <a href="#host-your-own-copy">Host your own copy</a>
</p>

## What it does

Tattoo artists and apprentices spend a lot of time tracing reference photos by hand or fighting with photo editors to get a clean outline. Tracer turns the photo into a stencil you can print and transfer.

- **Three styles:** **Lines** for a clean outline, **Solid** for blackwork and silhouettes, and **Lines and shading** for an outline with dot shading in the dark areas.
- **Sliders that make sense:** detail, darkness, line weight, smoothing and speck removal. The stencil updates as you move them.
- **Mirror** with one tick, for thermal paper or hand transfer.
- **Prints at true size.** Type the width you want in centimetres or inches, choose A4, US Letter or A5, and Tracer prints it at exactly that size, with a 5 cm test line to check against a ruler.
- **Sharp at any size.** The stencil is made again at 300 dots per inch for printing and downloads, not stretched from the preview.
- **PNG downloads** on white or with a clear background, with the print size saved inside the file so other apps print it at the right size too.
- **Private.** Everything happens in your browser. Photos aren't uploaded, and there's nothing to sign up for.

## Use it

1. Open **[Tracer](https://amancollective.github.io/tracer/)** on a computer, tablet or phone.
2. Press **Choose a photo**, drop one onto the preview, or paste it. To try it first, press **Try it with a sample drawing**.
3. Pick a style, then move the sliders until the stencil looks right:
   - **Detail** adds or removes small lines.
   - **Darkness** decides how much counts as dark in Solid and shading.
   - **Line weight** makes every line thicker or thinner.
   - **Smooth the photo** hides skin texture, grain and noise before the lines are drawn.
   - **Remove specks** cleans up stray dots.
4. Set the width under **Print size**, then press **Print at true size** or **Download PNG**.

The best photos are sharp, evenly lit and have one clear subject. If the background is busy, crop it out first or raise **Remove specks**.

## Printing at true size

Tracer sets the page size and the picture's size for you. Browsers sometimes shrink pages to fit, so in the print window:

- Set **Scale** to **100%**, or turn off **Fit to page** or **Shrink to fit**.
- Choose the same paper size you picked in Tracer.
- After printing, measure the 5 cm line under the stencil. If it's 5 cm, the stencil is the size you asked for.

For thermal stencil printers, download the PNG instead and print it from the printer's own app. The PNG carries its size, so it comes out at the width you chose.

## Host your own copy

Studios can run their own copy for free. The `app` folder is the whole app: plain files with no server code.

### Netlify, in one click

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/amancollective/tracer)

### GitHub Pages

1. Sign in to GitHub and press **Fork** at the top of this page.
2. In your copy, go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish to GitHub Pages** and press **Run workflow**. Your copy appears at `https://your-name.github.io/tracer/`.

### On your own computer

You need [Node.js](https://nodejs.org) 22 or newer. Nothing else gets installed.

```bash
git clone https://github.com/amancollective/tracer.git
cd tracer
npm run dev
```

Then open http://localhost:4321.

## Privacy

Tracer is a web page that does its work in your browser. Your photos aren't uploaded anywhere, the page loads nothing from other companies, and it sets no cookies. Its security policy stops it from contacting any other site.

## Questions

**Is it really free?** Yes. It's open source and runs on your own device.

**Does it work on a tablet?** It's made to. The layout fits small screens, and in Safari you print from the share menu's **Print** option.

**Can I use the stencils commercially?** Yes. What you make with Tracer is yours. The usual rules about using other people's artwork as reference still apply.

## Want help?

Tracer is made by **Aman Dudeja**. If you'd like it set up for your studio, with your own branding, or a tool like this built for your business, get in touch at **[amandudeja.com](https://amandudeja.com)**.

## Contributing

Ideas, bug reports and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Brand files and rules for the logo are in [docs/brand.md](docs/brand.md).

## Licence

Tracer is released under the [GNU Affero General Public Licence, version 3](LICENSE). You can use it, change it and host it for free, in your studio or anywhere else. If you change it and offer it to other people as a service, you share your changes under the same licence, so hosted versions stay as open as this one.

The fonts in `app/fonts` keep their own [SIL Open Font Licence](app/fonts/README.md). The Tracer name and logo are covered by the rules in [docs/brand.md](docs/brand.md#using-the-name-and-logo).
