// Both HTML displays include the stylesheet link. The compiler check supplies CSS separately.
window.forgeGreeting = {
  html: `<native-window title="Greeting">
  <label>Your name</label>
  <input id="name" value="Ada">
  <button id="greet">Say hello</button>
  <label id="reply">Ready</label>
</native-window>`,

  css: `native-window {
  width: 340px;
  height: 244px;
  padding: 20px;
  gap: 10px;
}
label { height: 22px; }
input, button { height: 34px; }
button { width: 112px; }`,

  main: `include!(concat!(env!("OUT_DIR"), "/native_ui.rs"));

fn main() -> native_ui::Result<()> {
    let app = AppUi::new()?;
    let name = app.name.clone();
    let reply = app.reply.clone();

    app.greet.on_click(move || {
        let result = name.text().and_then(|text| {
            let value = text.trim();
            if value.is_empty() {
                reply.set_text("Enter your name.")
            } else {
                reply.set_text(&format!("Hello, {value}!"))
            }
        });
        if let Err(error) = result {
            eprintln!("Could not update the greeting: {error}");
        }
    })?;
    app.run()
}`,

  build: `fn main() -> Result<(), html_to_native::CompileError> {
    html_to_native::compile("ui/index.html")?;
    Ok(())
}`,

  cargo: `[package]
name = "hello-forge"
version = "0.1.0"
edition = "2024"

[dependencies.native-ui]
path = "../kgn-ui"
features = ["window", "label", "text-box", "button"]

[build-dependencies]
html-to-native = { path = "../kgn-forge-html" }`,
};
