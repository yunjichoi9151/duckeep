"use client";

// 새 일정 맨 위: 스레드 발매 정보 글을 통째로 붙여넣고 "채우기"를 누르면 아래 칸이 채워진다.
// 사진은 글과 같이 복사되지 않으니 따로 저장해 아래 이미지 칸에 넣는다(복사한 사진은 ⌘V로 붙여넣기).
// 제보자 아이디는 이 기기에 기억해 두어 다음 글에도 그대로 쓴다.
import { useState, useSyncExternalStore } from "react";
import { Button, TextArea, TextField, toast } from "@otbon/react";
import { parseThreadsPost, type PasteDraft } from "@/lib/threads-paste";
import formStyles from "@/components/form/form.module.css";

const REPORTER_KEY = "duckeep:paste-reporter";
const noSubscribe = () => () => {};

function storedReporter(): string {
  try {
    return localStorage.getItem(REPORTER_KEY) ?? "";
  } catch {
    return "";
  }
}

export function ThreadsPasteBox({ tagNames, onFill }: { tagNames: string[]; onFill: (d: PasteDraft & { reporter: string }) => void }) {
  const [text, setText] = useState("");
  const [reporter, setReporter] = useState<string | null>(null);
  // 서버에서 그릴 때는 빈 값, 브라우저에서는 기억해 둔 아이디(화면이 어긋나지 않게)
  const remembered = useSyncExternalStore(noSubscribe, storedReporter, () => "");
  const who = reporter ?? remembered;
  return (
    <details className={formStyles.box}>
      <summary className={formStyles.label}>스레드 글 붙여넣기로 채우기</summary>
      <TextArea label="스레드 글" value={text} onChange={setText} placeholder="글 전체를 복사해서 붙여넣어 주세요" />
      <TextField label="제보자 스레드 아이디" value={who} onChange={setReporter} placeholder="예: 아이디" />
      <div>
        <Button
          size="sm"
          isDisabled={!text.trim()}
          onPress={() => {
            const d = parseThreadsPost(text, tagNames);
            try {
              localStorage.setItem(REPORTER_KEY, who);
            } catch {
              // 기억하지 못해도 이번 채우기는 된다
            }
            onFill({ ...d, reporter: who });
            setText("");
            toast.show({ message: d.title ? "아래 칸을 채웠어요. 확인하고 사진을 넣어 주세요" : "읽을 수 있는 내용이 없었어요" });
          }}
        >
          채우기
        </Button>
      </div>
    </details>
  );
}
