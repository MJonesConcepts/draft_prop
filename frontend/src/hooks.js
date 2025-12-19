import { useState, useEffect, useCallback } from 'react';
import { useWeb3 } from './Web3Context';

// Hook for managing drafts from blockchain
export function useDrafts() {
  const { contract, account } = useWeb3();
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDrafts = useCallback(async () => {
    if (!contract) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const draftIds = await contract.getAllDraftIds();
      const draftsData = [];

      for (const id of draftIds) {
        const draft = await contract.getDraft(id);
        // Check if draft exists (createdAt != 0)
        if (draft.createdAt > 0n) {
          const hasVoted = account
            ? await contract.hasVotedDraft(id, account)
            : false;

          draftsData.push({
            id: draft.id.toString(),
            author: draft.author,
            content: draft.content,
            yeas: Number(draft.yeas),
            nays: Number(draft.nays),
            createdAt: new Date(Number(draft.createdAt) * 1000),
            promoted: draft.promoted,
            propId: draft.propId > 0n ? draft.propId.toString() : null,
            hasVoted,
          });
        }
      }

      // Sort by newest first
      draftsData.sort((a, b) => b.createdAt - a.createdAt);
      setDrafts(draftsData);
    } catch (err) {
      console.error('Failed to fetch drafts:', err);
      setError(err?.message || 'Failed to fetch drafts');
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    fetchDrafts();
  }, [fetchDrafts]);

  // Listen for events
  useEffect(() => {
    if (!contract) return;

    const handleDraftCreated = () => fetchDrafts();
    const handleDraftVoted = () => fetchDrafts();
    const handleDraftPromoted = () => fetchDrafts();
    const handleDraftDeleted = () => fetchDrafts();

    contract.on('DraftCreated', handleDraftCreated);
    contract.on('DraftVoted', handleDraftVoted);
    contract.on('DraftPromoted', handleDraftPromoted);
    contract.on('DraftDeleted', handleDraftDeleted);

    return () => {
      contract.off('DraftCreated', handleDraftCreated);
      contract.off('DraftVoted', handleDraftVoted);
      contract.off('DraftPromoted', handleDraftPromoted);
      contract.off('DraftDeleted', handleDraftDeleted);
    };
  }, [contract, fetchDrafts]);

  const createDraft = async (content) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.createDraft(content);
    await tx.wait();
    await fetchDrafts();
  };

  const yeaDraft = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.yeaDraft(id);
    await tx.wait();
    await fetchDrafts();
  };

  const nayDraft = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.nayDraft(id);
    await tx.wait();
    await fetchDrafts();
  };

  const deleteDraft = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.deleteDraft(id);
    await tx.wait();
    await fetchDrafts();
  };

  return {
    drafts,
    loading,
    error,
    refetch: fetchDrafts,
    createDraft,
    yeaDraft,
    nayDraft,
    deleteDraft,
  };
}

// Hook for managing propositions from blockchain
export function useProps() {
  const { contract, account } = useWeb3();
  const [props, setProps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProps = useCallback(async () => {
    if (!contract) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const propIds = await contract.getAllPropIds();
      const propsData = [];

      for (const id of propIds) {
        const prop = await contract.getProp(id);
        // Check if prop exists and is active
        if (prop.createdAt > 0n && prop.active) {
          const hasVoted = account
            ? await contract.hasVotedProp(id, account)
            : false;

          propsData.push({
            id: prop.id.toString(),
            sourceDraftId: prop.sourceDraftId.toString(),
            author: prop.author,
            content: prop.content,
            yeas: Number(prop.yeas),
            nays: Number(prop.nays),
            createdAt: new Date(Number(prop.createdAt) * 1000),
            active: prop.active,
            hasVoted,
          });
        }
      }

      // Sort by newest first
      propsData.sort((a, b) => b.createdAt - a.createdAt);
      setProps(propsData);
    } catch (err) {
      console.error('Failed to fetch props:', err);
      setError(err?.message || 'Failed to fetch propositions');
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    fetchProps();
  }, [fetchProps]);

  // Listen for events
  useEffect(() => {
    if (!contract) return;

    const handlePropositionCreated = () => fetchProps();
    const handlePropositionVoted = () => fetchProps();
    const handlePropositionDeleted = () => fetchProps();

    contract.on('PropositionCreated', handlePropositionCreated);
    contract.on('PropositionVoted', handlePropositionVoted);
    contract.on('PropositionDeleted', handlePropositionDeleted);

    return () => {
      contract.off('PropositionCreated', handlePropositionCreated);
      contract.off('PropositionVoted', handlePropositionVoted);
      contract.off('PropositionDeleted', handlePropositionDeleted);
    };
  }, [contract, fetchProps]);

  const yeaProp = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.yeaProp(id);
    await tx.wait();
    await fetchProps();
  };

  const nayProp = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.nayProp(id);
    await tx.wait();
    await fetchProps();
  };

  const deleteProp = async (id) => {
    if (!contract) throw new Error('Contract not initialized');
    const tx = await contract.deleteProp(id);
    await tx.wait();
    await fetchProps();
  };

  // ✅ FIX: createProposition MUST be inside useProps so it can access contract + fetchProps
  const createProposition = useCallback(async (content) => {
    if (!contract) throw new Error('Contract not initialized');

    const tx = await contract.createProposition(content);
    await tx.wait();

    await fetchProps();
  }, [contract, fetchProps]);

  return {
    props,
    loading,
    error,
    refetch: fetchProps,
    yeaProp,
    nayProp,
    deleteProp,
    createProposition,
  };
}

// Hook for toast notifications
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  };

  return { toasts, addToast };
}
