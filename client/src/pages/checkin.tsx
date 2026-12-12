import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getCountryByCode } from "@/lib/countries";
import { buildReferralLink } from "@/lib/referral-link";
import {
  FORTUNE_WHEEL_DRAW_PRIZES,
  FORTUNE_WHEEL_PRIZES,
  getFortuneWheelLossRotationDegrees,
  getFortuneWheelRotationDegrees,
} from "@shared/fortune-wheel";
import CheckinGamePanel from "./checkin-game-panel";

interface FortuneWheelStatus {
  availableSpins: number;
}

interface ClaimResponse {
  success: boolean;
  won: boolean;
  amount: number | null;
  prizeIndex: number | null;
  lossBoundaryIndex: number | null;
  availableSpins: number;
  message?: string;
}

const SPIN_DURATION_MS = 5_450;

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-PH", {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export default function CheckinPage() {
  const { user, refreshUser } = useAuth();
  const [wheelRotationDegrees, setWheelRotationDegrees] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [resultAmount, setResultAmount] = useState<number | null>(null);
  const [isLossResult, setIsLossResult] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [isNoSpinsModalOpen, setIsNoSpinsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const spinTimer = useRef<number | null>(null);

  const statusQuery = useQuery<FortuneWheelStatus>({
    queryKey: ["/api/fortune-wheel/status"],
    enabled: Boolean(user),
  });

  useEffect(() => () => {
    if (spinTimer.current !== null) window.clearTimeout(spinTimer.current);
  }, []);

  const claimMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/fortune-wheel/spin", {});
      return response.json() as Promise<ClaimResponse>;
    },
    onMutate: () => {
      setErrorMessage(null);
      setResultAmount(null);
      setIsLossResult(false);
      setResultMessage(null);
      setIsNoSpinsModalOpen(false);
    },
    onSuccess: (result) => {
      const validWin =
        result.won === true &&
        typeof result.prizeIndex === "number" &&
        Number.isInteger(result.prizeIndex) &&
        result.prizeIndex >= 0 &&
        result.prizeIndex < FORTUNE_WHEEL_PRIZES.length &&
        typeof result.amount === "number" &&
        FORTUNE_WHEEL_DRAW_PRIZES[result.prizeIndex] === result.amount &&
        result.lossBoundaryIndex === null;
      const validLoss =
        result.won === false &&
        result.amount === null &&
        result.prizeIndex === null &&
        typeof result.lossBoundaryIndex === "number" &&
        Number.isInteger(result.lossBoundaryIndex) &&
        result.lossBoundaryIndex >= 0 &&
        result.lossBoundaryIndex < FORTUNE_WHEEL_PRIZES.length;

      if (!result.success || (!validWin && !validLoss)) {
        setErrorMessage("The spin result could not be verified.");
        void refreshUser();
        void queryClient.invalidateQueries({ queryKey: ["/api/fortune-wheel/status"] });
        return;
      }

      const targetRotation = result.won
        ? getFortuneWheelRotationDegrees(result.prizeIndex as number)
        : getFortuneWheelLossRotationDegrees(result.lossBoundaryIndex as number);
      if (spinTimer.current !== null) window.clearTimeout(spinTimer.current);
      setWheelRotationDegrees((current) =>
        current + targetRotation,
      );
      setIsSpinning(true);
      const spinDuration = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 650
        : SPIN_DURATION_MS;

      spinTimer.current = window.setTimeout(() => {
        setIsSpinning(false);
        setIsLossResult(!result.won);
        setResultAmount(result.won ? result.amount : null);
        setResultMessage(
          result.message ||
            (result.won
              ? `You won ${formatAmount(result.amount ?? 0)} PHP!`
              : "Sorry, you did not win a prize this time."),
        );
        void Promise.allSettled([
          queryClient.invalidateQueries({ queryKey: ["/api/fortune-wheel/status"] }),
          queryClient.invalidateQueries({ queryKey: ["/api/transactions"] }),
          refreshUser(),
        ]);
      }, spinDuration);
    },
    onError: (error: Error) => {
      const status = (error as Error & { status?: number }).status;
      if (status === 400) {
        setIsNoSpinsModalOpen(true);
        void statusQuery.refetch();
        return;
      }
      setErrorMessage(
        error.message || "Could not spin the wheel. Try again.",
      );
    },
  });

  if (!user) return null;

  const availableSpins = statusQuery.data?.availableSpins ?? 0;
  const visibleError =
    errorMessage ||
    (statusQuery.isError
      ? "Could not verify your free spins right now."
      : null);
  const currencyLabel = getCountryByCode(user.country)?.currency || "PHP";
  const accountBalance = Number(user.balance);
  const invitationLink = user.referralCode
    ? buildReferralLink(window.location.origin, user.referralCode)
    : "";

  return (
    <CheckinGamePanel
      labels={[...FORTUNE_WHEEL_PRIZES]}
      accountBalance={Number.isFinite(accountBalance) ? accountBalance : 0}
      currencyLabel={currencyLabel}
      invitationLink={invitationLink}
      wheelRotationDegrees={wheelRotationDegrees}
      isSpinning={isSpinning}
      isClaiming={claimMutation.isPending || statusQuery.isLoading}
      availableSpins={availableSpins}
      resultAmount={resultAmount}
      isLossResult={isLossResult}
      resultMessage={resultMessage}
      isNoSpinsModalOpen={isNoSpinsModalOpen}
      errorMessage={visibleError}
      onDismissNoSpins={() => setIsNoSpinsModalOpen(false)}
      onDismissResult={() => {
        setResultAmount(null);
        setIsLossResult(false);
        setResultMessage(null);
      }}
      onPlay={() => {
        if (claimMutation.isPending || isSpinning || statusQuery.isLoading) return;
        if (statusQuery.isError) {
          setErrorMessage("Could not verify your free spins right now.");
          return;
        }
        if (availableSpins < 1) {
          setIsNoSpinsModalOpen(true);
          return;
        }
        claimMutation.mutate();
      }}
    />
  );
}
