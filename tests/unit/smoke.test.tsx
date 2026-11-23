import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/app/App';

describe('application shell', () => {
  it('exposes the reference viewer regions', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /sarge's plastic forge/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /3d model viewport/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wireframe' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Animation timeline' })).toBeInTheDocument();
  });

  it('loads a real model through the file control and exposes selection metadata', async () => {
    render(<App />);
    const bytes = await readFile('Resource/Models/army_riff/army_riff.god');
    const secondBytes = await readFile('Resource/Models/prop_doll/prop_doll.god');
    const file = new File([bytes], 'army_riff.god');
    const secondFile = new File([secondBytes], 'prop_doll.god');

    fireEvent.change(screen.getByLabelText('File...'), { target: { files: [file, secondFile] } });

    await waitFor(() => expect(screen.getByText('LINK ESTABLISHED')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('2 ASSETS LOADED')).toBeInTheDocument());
    expect(screen.getByRole('treeitem', { name: 'army_riff.god' })).toBeInTheDocument();
    const secondRow = screen.getByRole('treeitem', { name: 'prop_doll.god' });
    fireEvent.click(secondRow);
    expect(secondRow).toHaveClass('tree-row--selected');
    fireEvent.click(screen.getAllByRole('button', { name: 'Export model' }).find((button) => !button.hasAttribute('disabled'))!);
    expect(screen.getByRole('dialog', { name: 'Export model' })).toHaveTextContent(/prop_doll\.god/i);
    fireEvent.click(screen.getAllByRole('button', { name: 'Console' })[0]);
    expect(screen.getByRole('dialog', { name: 'System console' })).toHaveTextContent(/loaded prop_doll\.god/i);
    expect(screen.getByText(/verts/i)).toBeInTheDocument();
  });
});
