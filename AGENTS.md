# AEO build and review

Read `aeo.config.json` before editing a mirrored source section. Verify each revised claim against its primary source and keep the year, jurisdiction and effective dates with the claim. Leave valid historical figures in their original context.

Run `npm run build` and `python3 scripts/check-aeo-next.py --write` to generate the mirrors from the pre-rendered public pages. Run the Python command without `--write` before opening a pull request. Keep calculator inputs and individualized results out of mirrors. Keep `toolautosubmit` off WebMCP forms.

The Python linter is maintained in `Oak-Main/master-aeo-core`. Update the copy from a reviewed core release.
