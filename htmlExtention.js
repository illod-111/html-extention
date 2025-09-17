class HtmlExtension {
  constructor() {
    // current doctype string
    this.doctype = '<!DOCTYPE html>';
    // stack to hold nested buffers while running SUBSTACKs
    this._buffers = [];
    // last generated HTML (reporter)
    this._lastHtml = '';
  }

  getInfo() {
    return {
      id: 'htmlextension_v2',
      name: 'HTML Tools',
      blocks: [
        {
          opcode: 'htmlContainer',
          blockType: Scratch.BlockType.COMMAND,
          text: '<html> [SUBSTACK]',
          arguments: {
            SUBSTACK: {
              type: Scratch.ArgumentType.SUBSTACK
            }
          }
        },
        {
          opcode: 'headContainer',
          blockType: Scratch.BlockType.COMMAND,
          text: '<head> [SUBSTACK]',
          arguments: {
            SUBSTACK: {
              type: Scratch.ArgumentType.SUBSTACK
            }
          }
        },
        {
          opcode: 'bodyContainer',
          blockType: Scratch.BlockType.COMMAND,
          text: '<body> [SUBSTACK]',
          arguments: {
            SUBSTACK: {
              type: Scratch.ArgumentType.SUBSTACK
            }
          }
        },
        {
          opcode: 'writeHtml',
          blockType: Scratch.BlockType.COMMAND,
          text: 'write html [TEXT]',
          arguments: {
            TEXT: {
              type: Scratch.ArgumentType.STRING,
              defaultValue: '<p>Hello</p>'
            }
          }
        },
        {
          opcode: 'setDoctype',
          blockType: Scratch.BlockType.COMMAND,
          text: 'set !DOCTYPE to [version]',
          arguments: {
            version: {
              type: Scratch.ArgumentType.STRING,
              menu: 'htmlVersions'
            }
          }
        },
        {
          opcode: 'htmlOutput',
          blockType: Scratch.BlockType.REPORTER,
          text: 'html output'
        }
      ],
      menus: {
        htmlVersions: [
          'HTML5',
          'HTML4.01 Transitional',
          'XHTML 1.0 Transitional'
        ]
      }
    };
  }

  // ---------- Helpers ----------
  _appendToCurrent(str) {
    if (!this._buffers.length) {
      // If nothing is open, start a top-level buffer so writes don't disappear
      this._buffers.push({ parts: [] });
    }
    this._buffers[this._buffers.length - 1].parts.push(String(str));
  }

  _doctypeForName(name) {
    switch ((name || '').toString()) {
      case 'HTML4.01 Transitional':
        return '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">';
      case 'XHTML 1.0 Transitional':
        return '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';
      case 'HTML5':
      default:
        return '<!DOCTYPE html>';
    }
  }

  // ---------- Container blocks (C-shaped; accept SUBSTACK) ----------
  htmlContainer(args, util) {
    // push a new buffer for this <html> block
    this._buffers.push({ parts: [] });

    // run the substack (util.startBranch may be async)
    const p = (util && util.startBranch) ? util.startBranch(args.SUBSTACK) : Promise.resolve();

    // After the substack finishes, wrap and either append to parent or open a new window
    return Promise.resolve(p).then(() => {
      const buf = this._buffers.pop();
      const inner = buf.parts.join('');
      const wrapped = `<html>${inner}</html>`;
      // if there is a parent buffer, append the wrapped html there
      if (this._buffers.length) {
        this._appendToCurrent(wrapped);
      } else {
        // top-level: produce final html and open in new window
        const final = (this.doctype || '<!DOCTYPE html>') + '\n' + wrapped;
        this._lastHtml = final;
        // try to open a new window and write the HTML
        let w = null;
        try {
          w = window.open('', '_blank');
        } catch (e) {
          w = null;
        }
        if (w) {
          w.document.open();
          w.document.write(final);
          w.document.close();
        } else {
          // fallback: alert the HTML (if popup blocked) so user can copy it
          // keep it short: show first 400 chars then full in console
          alert('Could not open a new window (popup blocked?). The HTML was written to the console and stored in html output reporter.');
          console.log('Generated HTML:\n', final);
        }
      }
    });
  }

  headContainer(args, util) {
    this._buffers.push({ parts: [] });
    const p = (util && util.startBranch) ? util.startBranch(args.SUBSTACK) : Promise.resolve();
    return Promise.resolve(p).then(() => {
      const buf = this._buffers.pop();
      const inner = buf.parts.join('');
      const wrapped = `<head>${inner}</head>`;
      this._appendToCurrent(wrapped);
    });
  }

  bodyContainer(args, util) {
    this._buffers.push({ parts: [] });
    const p = (util && util.startBranch) ? util.startBranch(args.SUBSTACK) : Promise.resolve();
    return Promise.resolve(p).then(() => {
      const buf = this._buffers.pop();
      const inner = buf.parts.join('');
      const wrapped = `<body>${inner}</body>`;
      this._appendToCurrent(wrapped);
    });
  }

  // ---------- Other blocks ----------
  writeHtml(args) {
    const text = args.TEXT === undefined ? '' : args.TEXT;
    this._appendToCurrent(text);
  }

  setDoctype(args) {
    const v = args.version || 'HTML5';
    this.doctype = this._doctypeForName(v);
  }

  htmlOutput() {
    return this._lastHtml || (this._buffers.length ? this._buffers[this._buffers.length - 1].parts.join('') : '');
  }
}

Scratch.extensions.register(new HtmlExtension());
