# clottie.com

The website for Clottie, the name I put on my app side projects: a home page listing the apps, a blog, and error pages.

## Building

The home page is plain HTML and CSS. The blog and the error pages are built from it:

```sh
npm install          # once, for the markdown library
node make-site.js    # builds blog/ from posts/*.md, plus 404.html and 400.html
node make-frames.js  # only after changing the frame colours; rebuilds frames.css
```

To write a post, add `posts/YYYY-MM-DD-slug.md` starting with a `---` block that has a `title:` (optional: `summary:`, `draft: true`). See the top of `make-site.js` for details.

## Licence

The code and text of this site are licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later); see [LICENSE](LICENSE).

**Not covered by that licence:**

- **Images in `img/`** (the Clottie mascot and logos, app icons and other artwork): all rights reserved. Please don't reuse them without asking.
- **The uninspirational quote of the day**, which the home page loads from my GitHub profile README: all rights reserved, like the rest of that profile.
- **The quote on the 400 page** belongs to Flamingo; it's quoted here with a link to the source video.
- **Names and logos of other companies and products** mentioned on the site belong to their owners.
