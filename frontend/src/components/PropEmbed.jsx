import { useWeb3 } from "../Web3Context";
import { useEffect, useState } from "react";

export default function PropEmbed({ propId }) {
  const { contract } = useWeb3();
  const [prop, setProp] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!contract) return;
      const p = await contract.getProp(propId);
      if (mounted) setProp(p);
    })();
    return () => { mounted = false; };
  }, [contract, propId]);

  if (!prop) return null;

  return (
    <div className="card" style={{ marginTop: 10, opacity: 0.95 }}>
      <strong>Shared Proposition #{propId}</strong>
      <p style={{ marginBottom: 0 }}>{prop.content}</p>
    </div>
  );
}
