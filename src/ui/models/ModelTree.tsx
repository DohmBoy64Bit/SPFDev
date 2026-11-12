import type { LoadedModel } from '../../application/ingestion';

interface TreeFolder {
  kind: 'folder';
  name: string;
  path: string;
  folders: Map<string, TreeFolder>;
  models: LoadedModel[];
}

function buildTree(models: LoadedModel[]): TreeFolder {
  const root: TreeFolder = { kind: 'folder', name: '', path: '', folders: new Map(), models: [] };
  for (const model of models) {
    const parts = model.path.replace(/\\/g, '/').split('/');
    let folder = root;
    for (const part of parts.slice(0, -1)) {
      const path = folder.path ? `${folder.path}/${part}` : part;
      let next = folder.folders.get(part);
      if (!next) {
        next = { kind: 'folder', name: part, path, folders: new Map(), models: [] };
        folder.folders.set(part, next);
      }
      folder = next;
    }
    folder.models.push(model);
  }
  return root;
}

function Folder({ folder, depth, selectedPath, onSelect }: { folder: TreeFolder; depth: number; selectedPath: string; onSelect: (model: LoadedModel) => void }) {
  return (
    <>
      {folder.name && (
        <details className="tree-folder" open>
          <summary style={{ paddingLeft: `${8 + depth * 15}px` }}>{folder.name}</summary>
          <FolderContents folder={folder} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} />
        </details>
      )}
      {!folder.name && <FolderContents folder={folder} depth={depth} selectedPath={selectedPath} onSelect={onSelect} />}
    </>
  );
}

function FolderContents({ folder, depth, selectedPath, onSelect }: { folder: TreeFolder; depth: number; selectedPath: string; onSelect: (model: LoadedModel) => void }) {
  return (
    <>
      {[...folder.folders.values()].sort((a, b) => a.name.localeCompare(b.name)).map((child) => <Folder key={child.path} folder={child} depth={depth} selectedPath={selectedPath} onSelect={onSelect} />)}
      {[...folder.models].sort((a, b) => a.path.localeCompare(b.path)).map((model) => (
        <div className={`tree-row${model.path === selectedPath ? ' tree-row--selected' : ''}`} style={{ paddingLeft: `${8 + depth * 15}px` }} role="treeitem" aria-selected={model.path === selectedPath} tabIndex={0} key={model.path} onClick={() => onSelect(model)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(model); } }}>{model.path.split(/[\\/]/).pop()}</div>
      ))}
    </>
  );
}

export function ModelTree({ models, selectedPath, onSelect }: { models: LoadedModel[]; selectedPath: string; onSelect: (model: LoadedModel) => void }) {
  if (!models.length) return <p className="empty-state">drop a folder of .god files, or use Load folder...</p>;
  return <div className="model-tree" role="tree" aria-label="Loaded model files"><Folder folder={buildTree(models)} depth={0} selectedPath={selectedPath} onSelect={onSelect} /></div>;
}
