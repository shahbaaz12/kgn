// Shared by reference so search can show the preview answer once.
const previewFaq = {
  id: 'preview',
  question: 'Does the preview run Rust?',
  answer: 'No. The preview uses HTML, JavaScript and sample data. Run the Rust example on your computer to try the native app.'
};

// Answers contain trusted inline HTML. The renderer adds the faq- ID prefix.
const topicFaqs = {
  start: [
    {
      id: 'cross-platform',
      question: 'Can I use the same Rust code on Windows, macOS and Linux?',
      answer: 'Yes. You can share the same Rust code for most controls. Build your app separately for each operating system. Some methods and <a href="#platforms">setup steps</a> vary by platform.'
    },
    {
      id: 'tools',
      question: 'What do I need before I start?',
      answer: 'Install stable Rust and the <a href="#platforms">build tools for your operating system</a>. The examples require a compatible version of <code>kgn-ui</code> in your Cargo registry.'
    },
    {
      id: 'app-folder',
      question: 'Where should I create my app folder?',
      answer: 'Create the project anywhere you keep your Rust apps. Run Cargo commands inside the new folder, alongside <code>Cargo.toml</code>. See <a href="#start/start-project">Create your app</a>.'
    }
  ],
  features: [
    {
      id: 'merge-features',
      question: 'Why do I get duplicate key or E0432 after adding a control?',
      answer: 'Keep one <code>kgn-ui</code> entry under <code>[dependencies]</code>. A label and a button need <code>features = ["label", "button"]</code>. See <a href="#troubleshooting/troubleshooting-duplicate-key">duplicate key</a> and <a href="#troubleshooting/troubleshooting-imports">E0432: unresolved import</a> for corrected code.'
    },
    {
      id: 'missing-import',
      question: 'Why can’t I import a component?',
      answer: 'Controls are off by default. Enable the matching feature in <code>Cargo.toml</code>. For example, <code>Button</code> needs <code>button</code>. If the import still fails, <a href="#troubleshooting/troubleshooting-imports">check the import path</a>.'
    },
    {
      id: 'feature-groups',
      question: 'Do I need to enable every feature?',
      answer: 'No. Enable only the controls you use, or choose a group such as <code>basic</code>. Use the <a href="#features/feature-list">feature list</a> to find names and groups. The <code>all</code> feature also includes the <a href="#examples/embedded_browser">browser</a>, which needs extra software on some systems.'
    },
    {
      id: 'trait-methods',
      question: 'I imported the control. Why is a method missing?',
      answer: 'You may need to import a trait, such as <code>Component</code> for <code>set_text</code> or <code>Layout</code> for <code>apply</code>. See <a href="#troubleshooting/troubleshooting-methods">E0599: no method named</a> for corrected imports, and the <a href="#api">API reference</a> for platform support.'
    }
  ],
  styling: [
    {
      id: 'customize',
      question: 'Can I change how a native control looks?',
      answer: 'Yes, within the limits of each control. Try changing the width or font size in the <a href="#components/button">Button preview</a>. The operating system still draws the button. Check the <a href="#styling/styling-native">styling limits</a> for your system.'
    },
    {
      id: 'native-look',
      question: 'Will my app look the same on every OS?',
      answer: 'Each OS draws its own native controls. Fonts, themes and display scaling can change the result. Check the native app on each target OS, including larger fonts and narrow windows.'
    },
    {
      id: 'spacing',
      question: 'When should I use margin, padding or gap?',
      answer: 'Use margin for space around a control, padding for space inside a control or layout, and gap for space between layout cells. Let the <a href="#layout">layout</a> update control positions when the window resizes.'
    }
  ],
  platforms: [
    {
      id: 'separate-builds',
      question: 'Do I need a separate build for each OS?',
      answer: 'Yes. Build for each operating system and processor you support. Use <a href="#platforms/platforms-release"><code>cargo build --release</code> and the output and shipping checks</a>. Run the app on each platform too. <code>cargo check</code> alone can’t tell you how the windows will look or behave.'
    },
    {
      id: 'system-tools',
      question: 'Which system tools does my build need?',
      answer: '<a href="#platforms/platforms-windows">Windows</a> needs the MSVC C++ build tools and Windows SDK. <a href="#platforms/platforms-macos">macOS</a> needs Xcode command line tools. <a href="#platforms/platforms-linux">Linux</a> needs the GTK 3 development libraries.'
    },
    {
      id: 'macos-tests',
      question: 'Has KGN UI been tested on a Mac?',
      answer: 'The Rust code passed checks for both Apple Silicon and Intel Macs. We still need to run the apps on a Mac to check the native controls and dialogs.'
    }
  ],
  examples: [
    previewFaq,
    {
      id: 'run-example',
      question: 'How do I run an example on my computer?',
      answer: 'Follow the <a href="#platforms">setup steps</a>. On the example page, follow <strong>Run this app</strong> to create a project. Add the dependency to <code>Cargo.toml</code>, copy the program to <code>src/main.rs</code> and run <code>cargo run</code> in the project folder.'
    },
    {
      id: 'copy-example',
      question: 'Can I use an example in my own app?',
      answer: 'Yes. Follow <strong>Use in your app</strong> on the example page and copy the program into <code>src/main.rs</code>. Keep one <code>kgn-ui</code> dependency in <code>Cargo.toml</code> and merge its features with the ones the example needs.'
    }
  ],
  'examples/hello_world': [
    {
      id: 'greeting-count',
      question: 'How does Say hello keep track of clicks?',
      answer: 'Each click adds one to the count and updates the greeting. The count starts over when you run the app again.'
    },
    previewFaq
  ],
  'examples/counter': [
    {
      id: 'shared-label',
      question: 'How can the button and layout use the same label?',
      answer: 'The example uses <a href="#state"><code>Rc</code> to share one label</a>. Clicking the button changes the text. Resizing the window moves the same label.'
    },
    previewFaq
  ],
  'examples/calculator': [
    {
      id: 'number-input',
      question: 'Can I use decimals and negative numbers?',
      answer: 'Yes. Try adding <code>-2.5</code> and <code>3</code>. The result is <code>0.5</code>.'
    },
    previewFaq
  ],
  'examples/simple_form': [
    {
      id: 'name-check',
      question: 'Why does an empty name show a message?',
      answer: 'The handler trims spaces before checking the name. Enter a name with 1 to 60 characters after trimming, then click Greet me. The result appears in the status label.'
    },
    previewFaq
  ],
  'examples/login_form': [
    {
      id: 'sample-login',
      question: 'Does this form sign me in to a service?',
      answer: 'No. Use the sample name <code>demo</code> and password <code>practice123</code>. The form checks them locally. Never enter a real password here.'
    },
    previewFaq
  ],
  'examples/settings': [
    {
      id: 'appearance-choice',
      question: 'Does choosing Dark change my system theme?',
      answer: 'No. Clicking <strong>Apply</strong> updates the example’s summary. Choose <strong>Reset defaults</strong> to restore the original settings.'
    },
    previewFaq
  ],
  'examples/registration': [
    {
      id: 'sample-account',
      question: 'Does submitting this form create an account?',
      answer: 'No. The form checks your entries locally. Use made-up details and the same sample password of at least eight characters in both fields.'
    },
    previewFaq
  ],
  'examples/data_table': [
    {
      id: 'quantity-range',
      question: 'Which quantities can I enter?',
      answer: 'Select a row and enter a whole number from 0 to 9999. The app updates that row’s quantity. Changes stay in memory and are lost when you close the window.'
    },
    previewFaq
  ],
  'examples/text_editor': [
    {
      id: 'save-before-close',
      question: 'Will closing the window ask me to save?',
      answer: 'No. Save your edits before closing the window. Only <strong>New</strong> and <strong>Open</strong> ask about unsaved edits.'
    },
    previewFaq
  ],
  'examples/file_explorer': [
    {
      id: 'read-only',
      question: 'Can this example change my files?',
      answer: 'No. The preview uses sample files. The Rust app lets you browse your own folders and read files without changing them.'
    },
    previewFaq
  ],
  'examples/multi_panel': [
    {
      id: 'temporary-notes',
      question: 'Are my notes saved when I close the notebook?',
      answer: 'No. Copy any text you want to keep before closing the window or loading another template.'
    },
    previewFaq
  ],
  'examples/embedded_browser': [
    {
      id: 'offline-page',
      question: 'Does the notebook need an internet connection?',
      answer: 'No. The notebook page comes with the app. The browser uses WebView2 on Windows, WebKitGTK 4.1 on Linux or WKWebView on macOS.'
    },
    previewFaq
  ]
};
