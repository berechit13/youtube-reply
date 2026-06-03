import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { GoogleGenerativeAI } from "@google/generative-ai";

const youtube = google.youtube({
  version: "v3",
  auth: process.env.YOUTUBE_API_KEY,
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
  try {
    const { videoUrl } = await req.json();

    if (!videoUrl) {
      return NextResponse.json({ error: "비디오 URL이 필요합니다." }, { status: 400 });
    }

    // 1. Extract Video ID
    let videoId = "";
    try {
      const urlObj = new URL(videoUrl);
      if (urlObj.hostname.includes("youtube.com")) {
        videoId = urlObj.searchParams.get("v") || "";
      } else if (urlObj.hostname.includes("youtu.be")) {
        videoId = urlObj.pathname.slice(1);
      }
    } catch (e) {
      return NextResponse.json({ error: "유효하지 않은 URL 형식입니다." }, { status: 400 });
    }

    if (!videoId) {
      return NextResponse.json({ error: "비디오 ID를 찾을 수 없습니다." }, { status: 400 });
    }

    // Check for API keys
    if (!process.env.YOUTUBE_API_KEY) {
      return NextResponse.json({ error: "YouTube API 키가 설정되지 않았습니다." }, { status: 500 });
    }
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "Gemini API 키가 설정되지 않았습니다." }, { status: 500 });
    }

    // 2. Fetch YouTube Comments (max 300)
    let comments: string[] = [];
    let nextPageToken: string | undefined = undefined;
    const MAX_PAGES = 3;

    for (let i = 0; i < MAX_PAGES; i++) {
      // @ts-expect-error - Google API types inference within block scopes can be tricky
      const ytResponse = await youtube.commentThreads.list({
        part: ["snippet"],
        videoId: videoId,
        maxResults: 100,
        textFormat: "plainText",
        pageToken: nextPageToken,
      });

      // Check if YouTube API returned an error or no items
      if (!ytResponse.data || !ytResponse.data.items) {
        break; // No more comments available or an issue occurred
      }

      const pageComments = ytResponse.data.items?.map(
        (item: any) => item.snippet?.topLevelComment?.snippet?.textDisplay || ""
      ) || [];

      comments = comments.concat(pageComments);
      nextPageToken = ytResponse.data.nextPageToken || undefined;

      if (!nextPageToken) {
        break; // No more comments available
      }
    }

    if (comments.length === 0) {
      return NextResponse.json({ error: "댓글이 없거나 가져올 수 없습니다." }, { status: 404 });
    }

    // 3. Analyze with Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
다음은 유튜브 영상의 댓글들입니다 (최대 300개). 이 댓글들을 분석하여 아래 JSON 형식으로 응답해주세요.
반드시 JSON 형식만 반환하고 다른 텍스트는 포함하지 마세요.

분석 내용:
1. 전체적인 분위기 (긍정, 부정, 중립) 및 요약.
2. 긍정/부정/중립 비율 (퍼센트 숫자만, 합해서 100).
3. 가장 많이 언급된 핵심 키워드 10개 (이유 생략, 해당 키워드가 댓글에서 언급된 횟수를 단어 뒤에 괄호로 표시. 예: 지게차(14), 물류(8)).
4. 댓글을 통해 도출할 수 있는 인사이트 (미래 예측, 상업 소설 작가를 위한 글감 영감 및 시인을 위한 시적 문장 추천, 자본주의적 관점에서 효율적인 사업 아이템).
   각 인사이트 항목은 서술식이 아닌, 2~3개의 핵심 요점으로 이루어진 배열(Array) 형태의 개조식으로 작성하세요.

응답 형식 (JSON):
{
  "summary": "전체 댓글의 종합 요약 (3~4문장)",
  "sentiment": {
    "positive": 50,
    "negative": 20,
    "neutral": 30
  },
  "keywords": ["키워드1(12)", "키워드2(8)", "키워드3(5)", "키워드4(3)", "키워드5(2)", "키워드6(2)", "키워드7(1)", "키워드8(1)", "키워드9(1)", "키워드10(1)"],
  "insights": {
    "futurePrediction": ["미래 예측 요점 1", "미래 예측 요점 2"],
    "writingInsight": ["글감 영감 요점 1", "글감 영감 요점 2"],
    "applicableItem": ["사업 아이템 요점 1", "사업 아이템 요점 2"]
  }
}

댓글 목록:
${comments.join("\n---\n")}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // Parse JSON safely
    let parsedResult;
    try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const jsonString = jsonMatch ? jsonMatch[0] : text;
        parsedResult = JSON.parse(jsonString);
    } catch (parseError: any) {
        console.error("Gemini Response parsing failed:", text);
        return NextResponse.json({ error: "분석 결과를 처리하는 중 오류가 발생했습니다." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: parsedResult,
      commentCount: comments.length
    });

  } catch (error: any) {
    console.error("Error analyzing comments:", error);
    let errorMessage = "서버 오류가 발생했습니다.";
    let statusCode = 500;
    
    if (error.message?.includes("503") || error.status === 503) {
      errorMessage = "현재 AI 모델(Gemini) 사용량이 많아 응답이 지연되고 있습니다. 잠시 후 다시 시도해주세요.";
      statusCode = 503;
    } else if (error.message?.includes("429") || error.status === 429) {
      errorMessage = "Gemini API의 무료 사용량(Quota)을 초과했습니다. API 키의 결제 계정을 확인하거나 다른 API 키를 사용해주세요.";
      statusCode = 429;
    } else if (error.response && error.response.status) { // Handle errors from googleapis
      statusCode = error.response.status;
      errorMessage = `YouTube API 오류: ${error.response.statusText || error.message}`;
      if (statusCode === 403) {
        errorMessage = "YouTube API 접근 권한이 없거나, 비디오 댓글이 비활성화되어 있습니다. API 키를 확인하거나 다른 비디오를 시도해주세요.";
      } else if (statusCode === 400) {
        errorMessage = "YouTube API 요청이 잘못되었습니다. 비디오 URL을 확인해주세요.";
      }
    } else if (error instanceof Error) {
      errorMessage = `처리 중 오류가 발생했습니다: ${error.message}`;
    }
    
    return NextResponse.json({ error: errorMessage }, { status: statusCode });
  }
}
