import Heading from "@tiptap/extension-heading";
import { Node, Extension } from "@tiptap/core";
import { Plugin, PluginKey, NodeSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// ─── 1. PRIVATE COMMENT EXTENSION ───
export const PrivateComment = Node.create({
  name: "privateComment",
  group: "block",
  content: "inline*",
  defining: true,

  parseHTML() {
    return [
      { tag: "div[data-private-comment]" },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", { "data-private-comment": "true", class: "private-comment-block", ...HTMLAttributes }, 0];
  },

  addCommands() {
    return {
      togglePrivateComment: () => ({ commands }: { commands: any }) => {
        return commands.toggleNode(this.name, "paragraph");
      },
    } as any;
  },
});

// ─── 2. HEADING FOLDING EXTENSION ───
export const HeadingFolding = Heading.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      collapsed: {
        default: false,
        parseHTML: element => element.getAttribute("data-collapsed") === "true",
        renderHTML: attributes => {
          if (attributes.collapsed) {
            return { "data-collapsed": "true" };
          }
          return {};
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("headingFolding"),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            const doc = state.doc;
            let collapsedLevel = 0;

            doc.forEach((node, offset) => {
              if (node.type.name === "heading") {
                const level = node.attrs.level;
                // Add widget button to H2/H3 headings
                if (level === 2 || level === 3) {
                  decorations.push(
                    Decoration.widget(offset + 1, (view, getPos) => {
                      const button = document.createElement("span");
                      button.className = "heading-collapse-btn";
                      button.innerHTML = node.attrs.collapsed ? " ▶ " : " ▼ ";
                      button.style.cursor = "pointer";
                      button.style.display = "inline-block";
                      button.style.width = "1.5em";
                      button.style.textAlign = "center";
                      button.style.userSelect = "none";
                      button.style.color = "var(--text3)";
                      
                      button.addEventListener("mousedown", (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const currentPos = getPos();
                        if (typeof currentPos === "number") {
                          const headingPos = currentPos - 1;
                          const headingNode = view.state.doc.nodeAt(headingPos);
                          if (headingNode && headingNode.type.name === "heading") {
                            const collapsed = !headingNode.attrs.collapsed;
                            view.dispatch(
                              view.state.tr.setNodeMarkup(headingPos, undefined, {
                                ...headingNode.attrs,
                                collapsed,
                              })
                            );
                          }
                        }
                      });
                      return button;
                    }, { side: -1 })
                  );
                }

                if (node.attrs.collapsed) {
                  collapsedLevel = level;
                } else if (level <= collapsedLevel) {
                  collapsedLevel = 0;
                }
              } else if (collapsedLevel > 0) {
                decorations.push(
                  Decoration.node(offset, offset + node.nodeSize, {
                    class: "collapsed-hidden-node",
                    style: "display: none !important;"
                  })
                );
              }
            });

            return DecorationSet.create(doc, decorations);
          }
        }
      })
    ];
  }
});

// ─── 3. DRAG-TO-REORDER PLUGIN ───
export const DragHandlePlugin = () => {
  let dragHandle: HTMLElement | null = null;
  let activePos = -1;

  return new Plugin({
    key: new PluginKey("dragHandle"),
    view(editorView) {
      // Create drag handle DOM element
      dragHandle = document.createElement("div");
      dragHandle.className = "editor-drag-handle";
      dragHandle.draggable = true;
      dragHandle.innerHTML = "⋮⋮"; // grip icon
      dragHandle.style.position = "absolute";
      dragHandle.style.display = "none";
      dragHandle.style.cursor = "grab";
      dragHandle.style.zIndex = "50";
      dragHandle.style.width = "18px";
      dragHandle.style.height = "24px";
      dragHandle.style.lineHeight = "24px";
      dragHandle.style.textAlign = "center";
      dragHandle.style.color = "var(--text4)";
      dragHandle.style.fontFamily = "monospace";
      dragHandle.style.fontSize = "14px";
      dragHandle.style.fontWeight = "bold";
      dragHandle.style.userSelect = "none";
      
      const parent = editorView.dom.parentElement;
      if (parent) {
        parent.style.position = "relative";
        parent.appendChild(dragHandle);
      }

      // Drag start handler: selects the target block and sets dragging slice
      const onDragStart = (e: DragEvent) => {
        if (activePos === -1) return;
        
        const state = editorView.state;
        const node = state.doc.nodeAt(activePos);
        if (!node) return;

        const selection = NodeSelection.create(state.doc, activePos);
        editorView.dispatch(state.tr.setSelection(selection));
        editorView.focus();

        if (e.dataTransfer) {
          const nodeDom = editorView.nodeDOM(activePos) as HTMLElement;
          if (nodeDom) {
            e.dataTransfer.setDragImage(nodeDom, 0, 0);
          }
          
          // Inject dragged slice into editorView so ProseMirror drop handler parses it
          (editorView as any).dragging = {
            slice: selection.content(),
            move: true,
          };
        }
      };

      const onDragEnd = () => {
        (editorView as any).dragging = null;
      };

      dragHandle.addEventListener("dragstart", onDragStart);
      dragHandle.addEventListener("dragend", onDragEnd);

      // Track mouse position and place drag handle
      const onMouseMove = (e: MouseEvent) => {
        if (!dragHandle) return;

        // Skip while dragging
        if ((editorView as any).dragging) return;

        const target = e.target as HTMLElement;
        if (!target) return;

        // Keep handle visible if hover is over the handle itself
        if (target === dragHandle || dragHandle.contains(target)) {
          return;
        }

        // Traverse up to find direct child of ProseMirror editor DOM
        let current = target;
        while (current && current.parentElement && !current.parentElement.classList.contains("ProseMirror")) {
          current = current.parentElement;
        }

        if (!current || !current.parentElement) {
          return;
        }

        // Get ProseMirror position of the block node
        const blockPos = editorView.posAtDOM(current, 0);
        if (blockPos === undefined || blockPos < 0) return;

        const doc = editorView.state.doc;
        const node = doc.nodeAt(blockPos);
        if (!node || node.type.name === "doc") {
          dragHandle.style.display = "none";
          activePos = -1;
          return;
        }

        activePos = blockPos;

        // Compute coordinates
        const rect = current.getBoundingClientRect();
        const parentRect = parent?.getBoundingClientRect();
        if (parentRect) {
          const top = rect.top - parentRect.top + (parent?.scrollTop || 0);
          const left = rect.left - parentRect.left - 24; // 24px left of block
          
          dragHandle.style.top = `${top + (rect.height - 24) / 2}px`;
          dragHandle.style.left = `${left}px`;
          dragHandle.style.display = "block";
        }
      };

      editorView.dom.addEventListener("mousemove", onMouseMove);
      
      const onMouseLeave = () => {
        if (dragHandle) dragHandle.style.display = "none";
        activePos = -1;
      };
      
      parent?.addEventListener("mouseleave", onMouseLeave);

      return {
        destroy() {
          if (dragHandle) {
            dragHandle.removeEventListener("dragstart", onDragStart);
            dragHandle.removeEventListener("dragend", onDragEnd);
            dragHandle.remove();
          }
          editorView.dom.removeEventListener("mousemove", onMouseMove);
          parent?.removeEventListener("mouseleave", onMouseLeave);
        }
      };
    }
  });
};

export const DragHandleExtension = Extension.create({
  name: "dragHandleExtension",
  addProseMirrorPlugins() {
    return [DragHandlePlugin()];
  },
});

