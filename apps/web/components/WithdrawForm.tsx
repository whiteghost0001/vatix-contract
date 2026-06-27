"use client";

import { useState } from "react";
import { useWallet } from "@/context/WalletContext";
import { invokeContract, MARKET_CONTRACT_ID } from "@/lib/soroban";
import { amountToScVal, addressToScVal, u32ToScVal } from "@/lib/contract-client";

/** Minimum withdrawal: 0.0000001 tokens (1 stroop) */
const MIN_AMOUNT = 0.0000001;
/** Maximum withdrawal: i128::MAX / 2 in token units (10^7 stroops each) */
const MAX_AMOUNT = 9_223_372_036_854.775;

function validateWithdrawInputs(amount: string, marketId: string): string | null {
  const parsedMarketId = parseInt(marketId, 10);
  if (!marketId || isNaN(parsedMarketId) || parsedMarketId <= 0) {
    return "Market ID must be a positive integer.";
  }
  const parsedAmount = parseFloat(amount);
  if (!amount || isNaN(parsedAmount)) {
    return "Enter a valid amount.";
  }
  if (parsedAmount < MIN_AMOUNT) {
    return `Amount must be at least ${MIN_AMOUNT} (1 stroop).`;
  }
  if (parsedAmount > MAX_AMOUNT) {
    return `Amount must not exceed ${MAX_AMOUNT.toLocaleString()}.`;
  }
  return null;
}

export function WithdrawForm() {
  const { address } = useWallet();
  const [amount, setAmount] = useState("");
  const [marketId, setMarketId] = useState("1");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      setError("Connect your Freighter wallet first.");
      return;
    }

    if (!MARKET_CONTRACT_ID) {
      setError("Market contract ID not configured. Set NEXT_PUBLIC_MARKET_CONTRACT_ID in .env.local");
      return;
    }

    const validationError = validateWithdrawInputs(amount, marketId);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError(null);
    setTxHash(null);

    try {
      // Convert amount to stroops (1 token = 10^7 stroops for USDC-like tokens)
      const amountInStroops = Math.floor(parseFloat(amount) * 10_000_000).toString();
      
      // Prepare contract arguments for withdraw_unused_collateral(market_id: u32, user: Address, amount: i128)
      const args = [
        u32ToScVal(parseInt(marketId)),
        addressToScVal(address),
        amountToScVal(amountInStroops),
      ];

      // Invoke the withdraw_unused_collateral method
      const result = await invokeContract(
        MARKET_CONTRACT_ID,
        "withdraw_unused_collateral",
        args,
        address
      );

      setTxHash(result.hash);
      setAmount("");
    } catch (err) {
      console.error("Withdrawal error:", err);
      setError(err instanceof Error ? err.message : "Withdrawal failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-lg border border-slate-200 p-4 dark:border-slate-700 sm:p-6"
    >
      <h3 className="text-base font-semibold sm:text-lg">Withdraw funds</h3>
      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="withdraw-market-id"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Market ID
          </label>
          <input
            id="withdraw-market-id"
            type="number"
            min={1}
            step={1}
            value={marketId}
            onChange={(e) => setMarketId(e.target.value)}
            placeholder="1"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>
        <div>
          <label
            htmlFor="withdraw-amount"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Amount
          </label>
          <input
            id="withdraw-amount"
            type="number"
            step="0.0000001"
            min={MIN_AMOUNT}
            max={MAX_AMOUNT}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Min: {MIN_AMOUNT} — Max: {MAX_AMOUNT.toLocaleString()}
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        {txHash && (
          <p className="text-sm text-green-600 dark:text-green-400">
            Withdrawn! Tx: {txHash.slice(0, 8)}...{txHash.slice(-8)}
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading || !amount || !address}
          aria-label={isLoading ? "Processing withdrawal" : "Withdraw funds"}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          {isLoading ? "Processing..." : "Withdraw"}
        </button>
      </div>
    </form>
  );
}
