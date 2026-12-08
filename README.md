# clottie.com

The website for Clottie, the name I put on my app side projects: a home page listing the apps, a blog, and error pages.

## Building

The home page is plain HTML and CSS. The blog and the error pages are built from it:

```sh
npm install          # once, for the markdown library
node make-site.js    # builds blog/ from posts/*.md, plus the error pages (404, 400, 429, 500)
node make-frames.js  # only after changing the frame colours; rebuilds frames.css
```

To write a post, add `posts/YYYY-MM-DD-slug.md` starting with a `---` block that has a `title:` (optional: `summary:`, `draft: true`). See the top of `make-site.js` for details.

## License

The code and text of this site are licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later); see [LICENSE](LICENSE).

**Not covered by that license:**

- **Images in `img/`** (the Clottie mascot and logos, app icons and other artwork): all rights reserved. Please don't reuse them without asking, with one exception below.
  - **Referring to Clottie or its apps is fine.** You can use the Clottie logo or an app's icon to point to Clottie or that app, for example in an article, a review, a list of tools or a link to the site. Keep it unchanged, and don't use it in a way that suggests Clottie made, sponsors or endorses something it didn't, or that it's your own brand.
- **The uninspirational quote of the day**, which the home page loads from my GitHub profile README: all rights reserved, like the rest of that profile.
- **Quotes credited to someone else** (like the Flamingo quotes on the error pages) belong to the person they're credited to. They're quoted here with a link to where they came from.
- **Names and logos of other companies and products** mentioned on the site belong to their owners.
