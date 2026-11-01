import '@visuallyjs/browser-ui/css/visuallyjs.css';
import './mindmap.css';
import { createSurface, BowtieLayout, registerParser, registerExporter, uuid, EVENT_GRAPH_CLEARED, EVENT_UNDO, EVENT_REDO, EVENT_CANVAS_CLICK, CONNECTOR_TYPE_STRAIGHT, AnchorLocations, ControlsComponent, MiniviewPlugin, VanillaInspector } from '@visuallyjs/browser-ui';
import { MINDMAP_JSON, mindmapJsonParser, mindmapJsonExporter } from './parser';
import { MAIN, SUBTOPIC, LEFT, RIGHT, CLASS_ADD_CHILD, CLASS_MINDMAP_DELETE, CLASS_MINDMAP_INFO } from './definitions';
const root = document.querySelector<HTMLElement>('#app')!;
root.innerHTML = '<div class="vjs-mindmap"><div class="vjs-mindmap-canvas"><div id="canvas" style="position:absolute;inset:0"></div><div id="controls" style="position:absolute;top:16px;left:16px"></div><div id="miniview" style="position:absolute;bottom:16px;left:16px"></div></div><div class="vjs-mindmap-rhs"><div class="description"><h3>Mindmap Builder</h3><ul><li>Click the note icon to inspect/edit a node.</li><li>Click X to delete a node and its descendants.</li><li>Click + to add a subtopic to the left or right.</li></ul></div><hr><div id="inspector"></div></div></div>';
registerParser(MINDMAP_JSON, mindmapJsonParser);
registerExporter(MINDMAP_JSON, mindmapJsonExporter);
const view = { nodes: { main: { template: `<div class="vjs-mindmap-main vjs-mindmap-vertex"><div class="vjs-mindmap-title">{{label}}</div><div class="vjs-mindmap-notes">{{notes}}</div><div class="${CLASS_MINDMAP_INFO}"></div><div class="${CLASS_ADD_CHILD}" data-direction="${LEFT}"></div><div class="${CLASS_ADD_CHILD}" data-direction="${RIGHT}"></div></div>` }, subtopic: { template: `<div class="vjs-mindmap-subtopic vjs-mindmap-vertex"><div class="vjs-mindmap-title">{{label}}</div><div class="vjs-mindmap-notes">{{notes}}</div><div class="${CLASS_MINDMAP_INFO}"></div><div class="${CLASS_ADD_CHILD}" data-direction="{{direction}}"></div><div class="${CLASS_MINDMAP_DELETE}"></div></div>` } } };
const surface = createSurface(document.querySelector<HTMLElement>('#canvas')!, {
    view, elementsDraggable: false, zoomToFit: true, relayoutOnEdgeConnect: true, consumeRightClick: false,
    layout: { type: BowtieLayout.type, options: { getRootNode: ds => ds.getNodes().find(d => d.type === MAIN), getUpstream: (_ds, v) => v.getAllEdges().filter(e => e.target.data.direction === LEFT).map(e => e.target), getDownstream: (_ds, v) => v.getAllEdges().filter(e => e.target.data.direction === RIGHT).map(e => e.target) } },
    edges: { connector: { type: CONNECTOR_TYPE_STRAIGHT, options: { stub: 20 } }, anchor: [AnchorLocations.Left, AnchorLocations.Right] },
    events: { [EVENT_CANVAS_CLICK]: () => surface.model.clearSelection() },
    modelEvents: [{ event: 'click', selector: '.' + CLASS_ADD_CHILD, callback: p => {
                const parent = p.objectInfo.obj;
                const direction = (p.eventTarget as HTMLElement).getAttribute('data-direction') || parent.data.direction;
                surface.model.transaction(() => { const child = surface.model.addNode({ id: uuid(), parentId: parent.id, label: 'New subtopic', children: [], type: SUBTOPIC, direction }); surface.model.addEdge({ source: parent, target: child }); });
            } }, { event: 'click', selector: '.' + CLASS_MINDMAP_DELETE, callback: p => {
                const descendants = surface.model.selectDescendants(p.objectInfo.obj, true);
                surface.model.transaction(() => surface.model.remove(descendants));
                relayout();
            } }, { event: 'click', selector: '.' + CLASS_MINDMAP_INFO, callback: p => surface.model.setSelection(p.objectInfo.obj) }]
} as any);
function relayout() { requestAnimationFrame(() => surface.relayout()); }
surface.model.bind(EVENT_UNDO, relayout);
surface.model.bind(EVENT_REDO, relayout);
surface.model.bind(EVENT_GRAPH_CLEARED, () => { surface.model.addNode({ id: uuid(), type: MAIN, left: [], right: [], label: 'Main' }); surface.zoomToFit(); });
new ControlsComponent(document.querySelector<HTMLElement>('#controls')!, surface);
surface.addPlugin({ type: MiniviewPlugin.type, options: { container: document.querySelector('#miniview') } });
new VanillaInspector({ ui: surface, container: document.querySelector<HTMLElement>('#inspector')!, templateResolver: () => '<div class="vjs-mindmap-inspector vjs-node-inspector"><div class="vjs-mindmap-inspector-section"><div>Label</div><input type="text" vjs-att="label" vjs-focus/></div><div class="vjs-mindmap-inspector-section"><div>Notes</div><textarea rows="10" vjs-att="notes"/></div></div>' });
surface.model.load({ url: '/dataset.json', type: MINDMAP_JSON });
