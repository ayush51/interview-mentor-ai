import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { Decoration, EditorView } from '@codemirror/view';
import { StateEffect, StateField } from '@codemirror/state';

const languages = { python: python(), java: java(), cpp: cpp() };
const setMarks = StateEffect.define();

// Highlights reviewed lines and keeps the highlight attached while the code is edited.
const marks = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes);
    for (const effect of tr.effects) {
      if (!effect.is(setMarks)) continue;
      const ranges = effect.value
        .filter((c) => c.line >= 1 && c.line <= tr.state.doc.lines)
        .map((c) => Decoration.line({ class: `cm-mark-${c.kind}` }).range(tr.state.doc.line(c.line).from));
      next = Decoration.set(ranges, true);
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export default forwardRef(function Editor({ language, code, onChange, comments }, ref) {
  const view = useRef(null);
  const apply = () => view.current?.dispatch({ effects: setMarks.of(comments) });
  useEffect(apply, [comments]);
  useImperativeHandle(ref, () => ({
    goTo(line) {
      const v = view.current;
      if (!v || line < 1 || line > v.state.doc.lines) return;
      v.dispatch({ selection: { anchor: v.state.doc.line(line).from }, scrollIntoView: true });
      v.focus();
    },
  }));
  return (
    <CodeMirror
      className="editor"
      height="100%"
      theme="dark"
      value={code}
      onChange={onChange}
      extensions={[languages[language], marks]}
      onCreateEditor={(v) => { view.current = v; apply(); }}
    />
  );
});
