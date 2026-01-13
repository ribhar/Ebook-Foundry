# Ebook-Foundry

A robust, Node.js-based toolchain for generating professional ebooks (EPUB and PDF) from Markdown.

## Features

*   **Single Source**: Generate both EPUB and PDF from the same Markdown files.
*   **Consistent Styling**: Uses `puppeteer` to render PDFs, ensuring they match your CSS exactly (including print-specific optimizations).
*   **Automated Workflow**: One command to build everything.
*   **Customizable**: distinctive separate `core.css` (base theme) and `local.css` (book-specific styles).

## Installation

1.  **Prerequisites**:
    *   Node.js installed.
    *   Pandoc installed (`pandoc` must be in your PATH).

2.  **Setup**:
    ```bash
    npm install
    ```

## Usage

1.  **Place your content**: Add your `.md` files to the `content/` directory. They are stitched together in alphabetical order.
2.  **Customize Styles**: Edit `templates/local.css` to change looking/feel.
3.  **Build**:
    ```bash
    node build.js
    ```

## Output

Artifacts are generated in the `output/` directory:
*   `output/My_First_Ebook.epub`
*   `output/My_First_Ebook.pdf`
