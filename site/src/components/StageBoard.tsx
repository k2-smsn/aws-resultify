// A board set on a table: a wooden frame, a shadow cast under it and a soft light from the top left. It carries the
// lead story on Home and the pinned board of a game page.
import { Board } from "../board/Board";

interface StageBoardProps {
  fen: string;
  arrow?: [string, string] | undefined;
  label: string;
}

export function StageBoard({ fen, arrow, label }: StageBoardProps) {
  return (
    <span className="stage-board">
      <span className="stage-frame">
        <Board fen={fen} arrow={arrow} label={label} />
      </span>
    </span>
  );
}
