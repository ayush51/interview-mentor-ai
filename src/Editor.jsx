import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { cpp } from '@codemirror/lang-cpp';
import { Decoration, EditorView, hoverTooltip, showTooltip } from '@codemirror/view';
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

function bubble(kind, text, onClose) {
  const dom = document.createElement('div');
  dom.className = `bubble ${kind}`;
  dom.textContent = text;
  if (onClose) {
    const close = dom.appendChild(document.createElement('button'));
    close.textContent = '×';
    close.setAttribute('aria-label', 'Dismiss tip');
    close.onclick = onClose;
  }
  return { dom };
}

// The live tip is a tooltip pinned to its line until it is dismissed or replaced.
const setTipEffect = StateEffect.define();
const liveTip = StateField.define({
  create: () => null,
  update(value, tr) {
    for (const effect of tr.effects) {
      if (!effect.is(setTipEffect)) continue;
      const t = effect.value;
      if (!t || t.line > tr.state.doc.lines) return null;
      const line = tr.state.doc.line(t.line);
      return { pos: line.from + line.text.search(/\S|$/), above: true, create: () => bubble('improve', t.text, t.onClose) };
    }
    return value && { ...value, pos: tr.changes.mapPos(value.pos) };
  },
  provide: (f) => showTooltip.from(f),
});

export default forwardRef(function Editor({ language, code, onChange, comments, tip, onCloseTip }, ref) {
  const view = useRef(null);
  const apply = () => view.current?.dispatch({ effects: setMarks.of(comments) });
  useEffect(apply, [comments]);
  const showTip = () => view.current?.dispatch({ effects: setTipEffect.of(tip && { ...tip, onClose: onCloseTip }) });
  useEffect(showTip, [tip]);
  const reviewed = useRef(comments);
  reviewed.current = comments;
  const hover = useMemo(() => hoverTooltip((v, pos) => {
    const line = v.state.doc.lineAt(pos);
    const found = reviewed.current.find((c) => c.line === line.number);
    return found ? { pos: line.from, above: true, create: () => bubble(found.kind, found.text) } : null;
  }), []);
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
      extensions={[languages[language], marks, liveTip, hover]}
      onCreateEditor={(v) => { view.current = v; apply(); showTip(); }}
    />
  );
});
