import { useWeb3 } from "../Web3Context";
import { useEffect, useState } from "react";

export default function DraftEmbed({ draftId }) {
  const { contract } = useWeb3();
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!contract) return;
      const d = await contract.getDraft(draftId);
      if (mounted) setDraft(d);
    })();
    return () => { mounted = false; };
  }, [contract, draftId]);

  if (!draft) return null;

  return (
    <div className="card" style={{ marginTop: 10, opacity: 0.95 }}>
      <strong>Shared Draft #{draftId}</strong>
      <p style={{ marginBottom: 0 }}>{draft.content}</p>
    </div>
  );
}
