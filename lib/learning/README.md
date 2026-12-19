# Learning Hub ownership boundary

The Learning Hub is deliberately isolated from the landing-page implementation:

- `app/learning/**` owns URLs, route states, and the nested layout.
- `components/learning/**` owns Learning Hub presentation and interaction.
- `lib/learning/**` owns learning models, content, translations, and language state.
- `components/AudienceTabs.js` contains the only landing-owned integration point: a link to `/learning`.
- `app/globals.css` contains only additive `learning-*` colour tokens for this feature.

Do not place Learning Hub copy in the landing-page `lib/content.js`, and do not import landing
components into the Learning layout. This keeps future landing-page redesigns from overwriting the
Learning Hub and allows the Learning folders to be moved or extended independently.

## Adding a module

1. Add the route beneath `app/learning/`.
2. Add its UI beneath `components/learning/`.
3. Add reviewed data through `lib/learning/`.
4. Add EN and BM keys to `learningTranslations.js`.
5. Add the route to `LearningNavigation.js` and cover it with a focused test.

Learning answers may exist in component state for the current session. Do not add saved progress,
scores, streaks, or learning-history storage without a separately reviewed account/data design.
