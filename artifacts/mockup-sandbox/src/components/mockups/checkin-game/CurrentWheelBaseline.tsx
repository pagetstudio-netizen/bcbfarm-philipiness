import CurrentVisual from "./CurrentVisual";

export function CurrentWheelBaseline() {
  return (
    <CurrentVisual
      labels={[100, 200, 300, 500, 1500, 5000, 7000, 30000, 35000]}
      wheelRotationDegrees={0}
      isSpinning={false}
      isClaiming={false}
      hasClaimedToday={false}
      resultAmount={null}
      errorMessage={null}
      onPlay={() => undefined}
    />
  );
}
