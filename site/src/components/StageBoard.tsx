// A large board with a thin frosted rim and a soft shadow, so it floats a little above the band. It carries the lead
// story on Home and the pinned board of a game page.
import { Board } from "../board/Board";

interface StageBoardProps {
  fen: string;
  arrow?: [string, string] | undefined;
  label: string;
  last?: [string, string] | undefined;
}

export function StageBoard({ fen, arrow, label, last }: StageBoardProps) {
  return (
    <span className="stage-board">
      <span className="stage-frame">
        <Board fen={fen} arrow={arrow} label={label} last={last} />
      </span>
    </span>
  );
}
