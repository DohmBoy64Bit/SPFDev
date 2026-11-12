import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ModelTree } from '../../src/ui/models/ModelTree';
import type { LoadedModel } from '../../src/application/ingestion';

function fakeModel(path: string): LoadedModel {
  return { path, file: new File([], path.split('/').pop()), model: {} as LoadedModel['model'] };
}

describe('model tree', () => {
  it('groups nested paths and selects a model row', () => {
    const onSelect = vi.fn();
    render(<ModelTree models={[fakeModel('units/army/army_riff.god'), fakeModel('units/prop_doll.god')]} selectedPath="" onSelect={onSelect} />);

    expect(screen.getByText('units')).toBeInTheDocument();
    expect(screen.getByText('army')).toBeInTheDocument();
    const row = screen.getByRole('treeitem', { name: 'army_riff.god' });
    row.click();
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ path: 'units/army/army_riff.god' }));
  });
});
