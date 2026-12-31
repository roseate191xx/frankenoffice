# Known issues

Problems that have been seen and repeated, newest check first. An AI, Claude,
does most of the testing and writes these up. "This build" means the problem
comes from the ARM packages here. "GenOffice everywhere" means an unchanged
GenOffice does the same.

<!-- list -->

## This build

- Text recognition (OCR) in scanned PDFs is not available. GenOffice has no OCR helper for Linux.
- There are no automatic updates.
- The terminal command is still called `genoffice`, so that existing scripts work. It clashes with an official GenOffice on the same computer.
- Signing in to Genspark and its AI features have not been tested.

## GenOffice everywhere

- Sheets: a workbook saved with a cell other than A1 selected opens with that cell highlighted, but anything typed straight away goes into A1 and replaces what is there. Click a cell before typing. Seen in 0.15.893 and 0.15.1296.
- Sheets: formula results and charts go blank for under a second just after saving, then come back. The saved file is correct. Seen in 0.15.893.
- Sheets: there is no File button on the ribbon. Use the application menu. Seen in 0.15.893.
