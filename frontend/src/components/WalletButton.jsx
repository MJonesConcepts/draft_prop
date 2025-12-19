import { useWeb3 } from '../Web3Context';

export default function WalletButton() {
  const {
    account,
    isConnecting,
    isConnected,
    hasWallet,
    connect,
    disconnect,
    formatAddress,
    getNetwork,
    chainId,
  } = useWeb3();

  if (!hasWallet) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn--primary"
      >
        Install MetaMask
      </a>
    );
  }

  if (isConnected) {
    const network = getNetwork();
    return (
      <div className="wallet-info">
        <div className="wallet-info__network">
          <span className="wallet-info__dot" />
          {network.name}
        </div>
        <button className="btn btn--wallet" onClick={disconnect}>
          <span className="wallet-info__address">{formatAddress(account)}</span>
          <span className="wallet-info__disconnect">Disconnect</span>
        </button>
      </div>
    );
  }

  return (
    <button
      className="btn btn--primary"
      onClick={connect}
      disabled={isConnecting}
    >
      {isConnecting ? 'Connecting...' : '🦊 Connect Wallet'}
    </button>
  );
}
