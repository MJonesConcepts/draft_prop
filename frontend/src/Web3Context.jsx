import { createContext, useContext, useEffect, useMemo, useCallback, useState } from "react";
import { ethers } from "ethers";
import contractInfo from "./contracts/DraftsAndPropositions.json";

const Web3Context = createContext(null);

// Networks your UI can label (includes legacy localhost 1337)
const NETWORKS = {
  1: { name: "Ethereum Mainnet", currency: "ETH" },
  11155111: { name: "Sepolia Testnet", currency: "SepoliaETH" },
  80002: { name: "Polygon Amoy", currency: "MATIC" },
  31337: { name: "Localhost (Hardhat)", currency: "ETH" },
  1337: { name: "Localhost (Legacy)", currency: "ETH" },
};

// What you WANT the app to use by default
const TARGET_CHAIN_ID = 31337;
const TARGET_CHAIN_HEX = `0x${TARGET_CHAIN_ID.toString(16)}`; // 0x7a69

const LOCALHOST_PARAMS = {
  chainId: TARGET_CHAIN_HEX,
  chainName: "Hardhat Localhost",
  rpcUrls: ["http://127.0.0.1:8545"],
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
};

const ALLOWED_LOCAL_CHAINS = new Set([31337, 1337]);

function isAddressLike(v) {
  return typeof v === "string" && /^0x[a-fA-F0-9]{40}$/.test(v);
}

export function Web3Provider({ children, contractABI, contractAddress }) {
  // Prefer explicit props, fallback to JSON, then env as last resort
  const ABI = contractABI || contractInfo?.abi || [];
  const ADDRESS =
    contractAddress ||
    contractInfo?.address ||
    (import.meta.env.VITE_CONTRACT_ADDRESS ? String(import.meta.env.VITE_CONTRACT_ADDRESS) : "");

  const ADMIN = (import.meta.env.VITE_ADMIN_ADDRESS || "").toLowerCase();

  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);

  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);

  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  const [adminAddress, setAdminAddress] = useState(ADMIN || null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [userDisconnected, setUserDisconnected] = useState(() => {
    return localStorage.getItem("wallet_disconnected") === "true";
  });

  const hasWallet =
    typeof window !== "undefined" && typeof window.ethereum !== "undefined";

  const getNetwork = useCallback(() => {
    if (!chainId) return { name: "Unknown Network", currency: "ETH" };
    return NETWORKS[chainId] || { name: `Unknown (${chainId})`, currency: "ETH" };
  }, [chainId]);

  const formatAddress = useCallback((addr) => {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  }, []);

  const readChainId = useCallback(async () => {
    if (!hasWallet) return null;
    const chainIdHex = await window.ethereum.request({ method: "eth_chainId" });
    return parseInt(chainIdHex, 16);
  }, [hasWallet]);

  const ensureLocalhostNetwork = useCallback(async () => {
    if (!hasWallet) return;

    const current = await readChainId();
    if (current === TARGET_CHAIN_ID) return;

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: TARGET_CHAIN_HEX }],
      });
    } catch (err) {
      // 4902 = chain not added in MetaMask
      if (err && err.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [LOCALHOST_PARAMS],
        });
      } else {
        throw err;
      }
    }
  }, [hasWallet, readChainId]);

  const initializeSignerAndContract = useCallback(
    async (web3Provider, selectedAccount) => {
      const nextSigner = await web3Provider.getSigner();
      setSigner(nextSigner);

      const network = await web3Provider.getNetwork();
      const currentChainId = Number(network.chainId);
      setChainId(currentChainId);

      // Admin is determined by env wallet address (not contract.admin())
      const admin = ADMIN || null;
      setAdminAddress(admin);
      setIsAdmin(
        !!admin &&
          !!selectedAccount &&
          admin.toLowerCase() === selectedAccount.toLowerCase()
      );

      // If not on allowed local chains, don’t instantiate local contract
      if (!ALLOWED_LOCAL_CHAINS.has(currentChainId)) {
        setContract(null);
        setError("Contract not found on this network. Please switch to a supported network.");
        setAccount(selectedAccount);
        return;
      }

      // Validate ABI + address before creating Contract (prevents target=null)
      const addr = (ADDRESS || "").trim();

      if (!Array.isArray(ABI) || ABI.length === 0) {
        setContract(null);
        setError("ABI missing. Check DraftsAndPropositions.json (abi) or contractABI prop.");
        setAccount(selectedAccount);
        return;
      }

      if (!isAddressLike(addr)) {
        setContract(null);
        setError(
          "Missing/invalid contract address. Check DraftsAndPropositions.json (address) or VITE_CONTRACT_ADDRESS."
        );
        setAccount(selectedAccount);
        return;
      }

      const contractInstance = new ethers.Contract(addr, ABI, nextSigner);
      setContract(contractInstance);

      setError(null);
      setAccount(selectedAccount);
    },
    [ABI, ADDRESS, ADMIN]
  );

  const connect = useCallback(async () => {
    if (!hasWallet) {
      setError("MetaMask not detected. Please install MetaMask.");
      return;
    }

    setIsConnecting(true);
    setError(null);
    localStorage.removeItem("wallet_disconnected");
    setUserDisconnected(false);

    try {
      // Force the desired network BEFORE requesting accounts
      await ensureLocalhostNetwork();

      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const selected = accounts?.[0] || null;

      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      setProvider(web3Provider);

      if (selected) {
        await initializeSignerAndContract(web3Provider, selected);
      } else {
        setAccount(null);
        setSigner(null);
        setContract(null);
      }
    } catch (err) {
      console.error("Connection failed:", err);
      setError(err?.message || "Connection failed.");
    } finally {
      setIsConnecting(false);
    }
  }, [hasWallet, ensureLocalhostNetwork, initializeSignerAndContract]);

  const disconnect = useCallback(() => {
    localStorage.setItem("wallet_disconnected", "true");
    setUserDisconnected(true);

    setAccount(null);
    setSigner(null);
    setContract(null);

    setError(null);
  }, []);

  // Robust switchNetwork that can also add localhost if missing
  const switchNetwork = useCallback(
    async (targetChainId) => {
      if (!hasWallet) return;

      const hex = `0x${Number(targetChainId).toString(16)}`;

      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: hex }],
        });
      } catch (err) {
        if (err && err.code === 4902 && Number(targetChainId) === TARGET_CHAIN_ID) {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [LOCALHOST_PARAMS],
          });
        } else {
          console.error("Failed to switch network:", err);
          setError(err?.message || "Failed to switch network.");
        }
      }
    },
    [hasWallet]
  );

  // Auto-reconnect on refresh (unless user explicitly disconnected)
  useEffect(() => {
    if (!hasWallet) return;
    if (userDisconnected) return;

    let mounted = true;

    (async () => {
      try {
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        const selected = accounts?.[0] || null;

        const web3Provider = new ethers.BrowserProvider(window.ethereum);
        if (!mounted) return;
        setProvider(web3Provider);

        if (selected) {
          await initializeSignerAndContract(web3Provider, selected);
        } else {
          setAccount(null);
          setSigner(null);
          setContract(null);
        }

        const cid = await readChainId();
        if (mounted && cid != null) setChainId(cid);
      } catch {
        // silent on boot
      }
    })();

    return () => {
      mounted = false;
    };
  }, [hasWallet, userDisconnected, initializeSignerAndContract, readChainId]);

  // Listen for MetaMask changes
  useEffect(() => {
    if (!hasWallet) return;

    const onAccountsChanged = async (accounts) => {
      const selected = accounts?.[0] || null;
      setAccount(selected);

      if (!selected || !provider) {
        setSigner(null);
        setContract(null);
        return;
      }

      await initializeSignerAndContract(provider, selected);
    };

    const onChainChanged = async (chainIdHex) => {
      const next = parseInt(chainIdHex, 16);
      setChainId(next);

      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      setProvider(web3Provider);

      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      const selected = accounts?.[0] || null;

      if (selected) {
        await initializeSignerAndContract(web3Provider, selected);
      } else {
        setSigner(null);
        setContract(null);
      }
    };

    window.ethereum.on("accountsChanged", onAccountsChanged);
    window.ethereum.on("chainChanged", onChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", onAccountsChanged);
      window.ethereum.removeListener("chainChanged", onChainChanged);
    };
  }, [hasWallet, provider, initializeSignerAndContract]);

  const value = useMemo(() => {
    return {
      provider,
      signer,
      contract,
      account,
      chainId,
      isAdmin,
      adminAddress,
      isConnecting,
      error,
      connect,
      disconnect,
      switchNetwork,
      getNetwork,
      formatAddress,
      isConnected: !!account,
      hasWallet,
    };
  }, [
    provider,
    signer,
    contract,
    account,
    chainId,
    isAdmin,
    adminAddress,
    isConnecting,
    error,
    connect,
    disconnect,
    switchNetwork,
    getNetwork,
    formatAddress,
    hasWallet,
  ]);

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider");
  }
  return context;
}
