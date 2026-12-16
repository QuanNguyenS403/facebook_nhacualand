'use strict';

/**
 * OMNICHANNEL AI COPYWRITING & SCRIPT PIPELINE FOR NHÀ CỦA LAND (nhacualand.com)
 * Powered by Official @google/genai SDK (Interactions API — gemini-3.8-flash)
 * Phạm vi: Chỉ duy nhất tại D:\Facebook (Fanpage Meta + Instagram + Threads)
 */

require('../lib/env-loader');
const { GoogleGenAI } = require('@google/genai');
const brand = require('../config/brand.json');
const promptArchitect = require('./prompt_architect');

function getCandidateModels() {
  const primary = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const fast = process.env.GEMINI_FAST_MODEL || 'gemini-3.1-flash-lite';
  return Array.from(new Set([primary, fast]));
}

async function callGemini(prompt, systemInstruction = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || process.env.OFFLINE_MODE === 'true') {
    if (process.env.OFFLINE_MODE === 'true') {
      return generateLocalFallback(prompt);
    }
    throw new Error('Chưa cấu hình GEMINI_API_KEY và không ở chế độ OFFLINE_MODE=true — bỏ slot, không dùng caption dự phòng cố định.');
  }

  const client = new GoogleGenAI({ apiKey });
  const rawTimeout = parseInt(process.env.GEMINI_TEXT_TIMEOUT_MS || '20000', 10);
  const timeoutMs = Number.isFinite(rawTimeout) && rawTimeout >= 1000 ? rawTimeout : 20000;
  let lastError = null;

  for (const model of getCandidateModels()) {
    let timeoutId = null;
    try {
      const params = {
        model,
        input: prompt,
        generation_config: {
          temperature: 0.7,
          max_output_tokens: 2048
        }
      };
      if (systemInstruction) {
        params.system_instruction = systemInstruction;
      }

      const interaction = await Promise.race([
        client.interactions.create(params),
        new Promise((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error(`Gemini Interactions timeout (${Math.round(timeoutMs / 1000)}s)`)),
            timeoutMs
          );
        })
      ]);

      if (interaction && interaction.output_text) {
        return interaction.output_text;
      }
    } catch (err) {
      lastError = err;
      // Nếu đã timeout thì fallback tức thì sang Template Nhà Của Land, không chờ thêm model thứ 2
      if (/timeout|timed out/i.test(String(err && err.message))) {
        break;
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  if (process.env.OFFLINE_MODE === 'true') {
    console.warn(`⚠️ Google Gemini Interactions API tạm bận (${lastError?.message}). OFFLINE_MODE=true -> dùng mẫu cục bộ.`);
    return generateLocalFallback(prompt);
  }
  throw new Error(`Gemini Interactions API lỗi (${lastError?.message || 'unknown'}) — bỏ slot, không dùng caption dự phòng cố định.`);
}

function generateLocalFallback(prompt = '') {
  const isVideo = prompt.includes('kịch bản') || prompt.includes('video ngắn Room Tour') || prompt.includes('ShortVideo');
  const archPrompt = promptArchitect.buildArchitecturalPrompt({ topic: prompt });
  const veoPrompt = promptArchitect.buildVeoVideoPrompt({ topic: prompt });

  if (isVideo) {
    const timeline = [
      {
        start_sec: 0,
        end_sec: 3,
        visual_action: `Wide vertical 9:16 doorway reveal into ${archPrompt.archetypeName}, curtains open showing natural daylight streaming across the clean floor`,
        customer_check_point: 'Kiểm tra ánh sáng tự nhiên và độ thoáng ngay từ cửa bước vào',
        voiceover: 'Bước vào xem phòng ban ngày, cứ thử tắt đèn để nhìn xem cửa sổ đón nắng tới đâu.',
        onscreen_text: ''
      },
      {
        start_sec: 3,
        end_sec: 6,
        visual_action: 'Smooth gimbal glide across the spotless work desk, tidy wardrobe storage and dry-wet separated living layout',
        customer_check_point: 'Quan sát bố cục bàn làm việc, tủ đồ và khoảng đi lại thực tế',
        voiceover: 'Góc bàn làm việc và tủ quần áo xếp gọn giúp căn phòng nhỏ vẫn dư chỗ thở sau giờ đi làm.',
        onscreen_text: ''
      },
      {
        start_sec: 6,
        end_sec: 9,
        visual_action: 'Slow calming pan over neatly made bed with fresh neutral linen beside the bright window looking out at greenery',
        customer_check_point: 'Kiểm tra góc ngủ yên tĩnh, thoáng khí và sạch sẽ',
        voiceover: 'Phòng gọn gàng, sạch sẽ và yên tĩnh thì tối về ngủ một giấc mới thật sự nhẹ người.',
        onscreen_text: ''
      }
    ];
    return JSON.stringify({
      title: `Kiểm Phòng Thực Tế: ${archPrompt.archetypeName}`,
      total_seconds: 9,
      hook_3s: 'Mở cửa phòng lúc ban ngày tắt hết đèn để xem độ sáng thực tế...',
      timeline,
      soundtrack_style: 'Acoustic / Lo-fi ấm áp, nhẹ nhàng, không lời',
      veo_prompt: promptArchitect.buildVeoVideoPrompt({ topic: prompt, scenes: timeline, aspectRatio: '9:16' }),
      space_archetype_id: archPrompt.archetypeId,
      space_archetype_name: archPrompt.archetypeName,
      call_to_action: ''
    });
  }

  const fbBody = `Đi xem phòng ban ngày nhớ tắt thử đèn để xem cửa sổ có đủ sáng tự nhiên không. Phòng gọn gàng, thoáng khí và rõ ràng tiền điện nước từ đầu giúp tối đi làm về ngủ ngon hơn hẳn.`;
  const igCaption = `Thử nhìn kỹ góc cửa sổ và cách xếp tủ đồ trong phòng lúc ban ngày. Một không gian sạch sẽ, đủ nắng giúp ở lâu thấy dễ chịu hơn nhiều.`;
  const threadsCaption = `Lúc đi xem phòng trọ, bạn thường kiểm tra góc nào đầu tiên trước khi quyết định? Mình hay xem ánh sáng ban ngày với đường thoát nước nhà tắm trước.`;

  return JSON.stringify({
    title: `Kinh Nghiệm Xem ${archPrompt.archetypeName}`,
    hook: 'Đi xem phòng ban ngày nhớ tắt thử đèn để kiểm tra ánh sáng...',
    body: fbBody,
    facebook_caption: fbBody,
    instagram_caption: igCaption,
    threads_caption: threadsCaption,
    call_to_action: '',
    hashtags: ['#phongtro', '#chothuephong'],
    visual_prompt: archPrompt.prompt,
    space_archetype_id: archPrompt.archetypeId,
    space_archetype_name: archPrompt.archetypeName,
    video_prompt: veoPrompt
  });
}

const SYSTEM_PERSONA = `Bạn là người bạn thân tình, nói chuyện mộc mạc như chính những người đang đi thuê trọ tại thành phố lớn.

QUY TẮC BẮT BUỘC TUYỆT ĐỐI (STRICT EDITORIAL MANDATES):
1. ĐỘ DÀI CỰC KỲ NGẮN GỌN & SÚC TÍCH:
   - Caption Facebook / Threads / Instagram CHỈ ĐƯỢC PHÉP DÀI TỪ 2 ĐẾN 4 CÂU NGẮN (tối đa 40 - 70 từ).
   - Tuyệt đối KHÔNG viết bài dài dòng, không viết văn tràng giang đại hải, không lý thuyết triết lý.
2. NGÔN TỪ THÔNG DỤNG, BÌNH DÂN, DỄ HIỂU & DỄ TIẾP CẬN:
   - Đối tượng người đọc là sinh viên, người đi làm, công nhân xa quê — những người không mấy khá giả, không cần văn hoa chữ nghĩa.
   - Dùng lời ăn tiếng nói mộc mạc, bình dân hằng ngày (như: "đi cày", "ngủ một giấc cho đã đời", "rõ ràng từng đồng", "ngõ ngách tối om", "ảnh một đằng phòng một nẻo").
   - Tuyệt đối KHÔNG dùng từ hoa mỹ, hàn lâm hay trau chuốt sáo rỗng.
3. TUYỆT ĐỐI KHÔNG QUẢNG CÁO, KHÔNG KÊU GỌI:
   - Không viết bài dạng rao vặt, không kêu gọi sale/cọc, không "liên hệ ngay", không văn phong cò mồi.
4. TUYỆT ĐỐI KHÔNG DÙNG CÂU KHẲNG ĐỊNH TỰ TÂNG BỐC:
   - Cấm mọi từ ngữ tự khen như "hàng đầu", "số 1", "chuyên nghiệp nhất", "khẳng định uy tín", "hoàn hảo nhất".
5. TUYỆT ĐỐI KHÔNG VIẾT RÕ TÊN RIÊNG:
   - CẤM TUYỆT ĐỐI nhắc đến các từ "nhacualand", "Nhà Cửa Land", "Nhà Của Land", "nhacualand.com", số hotline hay bất kỳ tên riêng nào trong caption và bài viết.
6. ĐÁNH TRÚNG NỖI ĐAU THỰC TẾ:
   - Ảnh ảo trên mạng vs phòng thực tế ẩm mốc, tối tăm.
   - Sợ phát sinh phụ phí mập mờ, điện nước giá cắt cổ.
   - Phòng bí bách không có cửa sổ, tường mỏng ồn ào không ngủ nổi.
   - Chung chủ gò bó giờ giấc, bất an chuyện an ninh mất cắp xe cộ.
   - Ước mong chỉ là phòng sạch, có ánh nắng sáng, tối ngủ yên giấc.`;

/**
 * Tạo gói bài đăng đa kênh hoàn chỉnh (Facebook Fanpage + Instagram + Threads + Image/Video Prompts)
 */
async function generatePost({
  topic,
  pillar = 'Nỗi Lòng Người Đi Thuê & Đời Sống Thực Tế',
  format = 'OMNICHANNEL_POST',
  channelBrief = null,
  renterQuestion = null,
  patternRef = null,
  patternMechanic = null,
  allowedClaims = [],
  evidenceRefs = [],
  skillContext = null
}) {
  const briefGuidance = [
    renterQuestion ? `- Câu hỏi trọng tâm của người thuê: "${renterQuestion}"` : null,
    patternMechanic ? `- Cơ chế triển khai (${patternRef || 'pattern'}): ${patternMechanic}` : null,
    channelBrief && channelBrief.facebook ? `- Góc Facebook: ${channelBrief.facebook}` : null,
    channelBrief && channelBrief.instagram ? `- Góc Instagram: ${channelBrief.instagram}` : null,
    channelBrief && channelBrief.threads ? `- Góc Threads: ${channelBrief.threads}` : null,
    Array.isArray(allowedClaims) && allowedClaims.length > 0 ? `- Dữ kiện được phép dùng: ${allowedClaims.join('; ')}` : '- Không tự nhận đã ở hay đi xem một căn cụ thể nếu không có dữ kiện xác minh.',
    skillContext && skillContext.skillVersion ? `- Chuẩn kỹ năng: ${skillContext.skillVersion}` : null
  ].filter(Boolean).join('\n');

  const prompt = `Hãy viết một caption cực kỳ NGẮN GỌN, BÌNH DÂN (2 đến 4 câu ngắn, tối đa 50 từ) về tâm tư đời thường của người đi thuê phòng trọ:
Chủ đề: "${topic}"
Góc nhìn: "${pillar}"
${briefGuidance ? `\nĐỊNH HƯỚNG BIÊN TẬP THEO KÊNH:\n${briefGuidance}` : ''}

YÊU CẦU BẮT BUỘC CHO CAPTION:
- Dài đúng 2 - 4 câu ngắn, súc tích, đọc trong 5 giây là hiểu ngay.
- Ngôn từ thông dụng, bình dân, dễ hiểu, gần gũi cho sinh viên và người đi làm bình thường, không văn hoa chữ nghĩa.
- Tuyệt đối KHÔNG quảng cáo, KHÔNG khẳng định tâng bốc.
- Tuyệt đối KHÔNG nhắc tên riêng (KHÔNG viết nhacualand, Nhà Cửa Land, nhacualand.com...).

YÊU CẦU ĐẶC BIỆT CHO VISUAL PROMPT (HÌNH ẢNH & VIDEO HƯỚNG KHÁCH HÀNG):
- "visual_prompt" và "video_prompt" PHẢI mô tả bằng tiếng Anh một căn phòng cho thuê thực tế tại Việt Nam SẠCH SẼ, GỌN GÀNG, SÁNG SỦA, ĐÓN NẮNG TỰ NHIÊN và phù hợp ngân sách người đi làm/sinh viên, bám sát chủ đề "${topic}".
- TUYỆT ĐỐI CẤM mô tả tường ẩm mốc, bong tróc, bẩn thỉu, giường bừa bộn hay phòng tối tăm xuống cấp trong visual_prompt/video_prompt (dù caption có nhắc nỗi đau đi xem phòng). Hình ảnh phải cho khách thấy tiêu chuẩn một căn phòng sạch thoáng nên tìm.
- Chọn 1 không gian cụ thể: Duplex gác lửng, ban công kính đón nắng, căn 1PN có sofa gọn, góc bếp sạch sẽ, phòng ngủ tối giản sáng thoáng, góc bàn làm việc bên cửa sổ, góc tủ quần áo ngăn nắp, hoặc phòng tắm vách kính khô ráo.
- Chỉ định rõ góc máy, ánh sáng tự nhiên và chi tiết nội thất thực tế, không chữ, không watermark.

Yêu cầu xuất ra đúng JSON hợp lệ:
{
  "title": "Tiêu đề ngắn 1 câu",
  "hook": "Câu mở đầu 1 dòng ngắn",
  "body": "Đoạn văn ngắn đúng 2-3 câu bình dân",
  "facebook_caption": "Caption Facebook ngắn gọn 2-4 câu bình dân, mỗi câu kết thúc bằng dấu chấm",
  "instagram_caption": "Caption Instagram ngắn gọn BẮT BUỘC 2-3 câu tách biệt bằng dấu chấm (không viết 1 câu)",
  "threads_caption": "Caption Threads ngắn gọn BẮT BUỘC 2-3 câu tách biệt bằng dấu chấm (không viết 1 câu)",
  "call_to_action": "",
  "hashtags": ["#phongtro", "#chothuephong"],
  "visual_prompt": "Unique English architectural interior prompt describing this specific rental space, natural lighting, clean composition, no text, no watermark",
  "video_prompt": "Continuous smooth gimbal room tour video prompt, warm daylight, peaceful mood, no text, no watermark"
}`;

function applyOfflinePatternCaptions(target, patternRef) {
  if (!target || !patternRef) return target;
  if (String(patternRef).startsWith('P02')) {
    target.facebook_caption = 'Tiền phòng ghi một dòng mà cuối tháng có khi phải cộng thêm mấy khoản. Lúc đi xem nên hỏi rõ khoản nào tính theo người, khoản nào tính theo cả phòng.';
    target.instagram_caption = 'Chia tờ giấy làm ba ô cho tiền tính theo phòng, theo người và theo số dùng. Đến cuối buổi xem sẽ dễ thấy ô nào còn bỏ trống.';
    target.threads_caption = 'Ở ghép hai người, bạn thường hỏi khoản nào trước khi tính tiền mỗi tháng. Có những khoản nhìn qua cứ tưởng cả phòng chỉ đóng một lần.';
  } else if (String(patternRef).startsWith('P01')) {
    target.facebook_caption = 'Lúc đi xem buổi tối, góc kê bàn trông sáng vì đèn đang bật. Muốn biết ban ngày ngồi làm có đủ sáng không, thử xin một đoạn quay đúng góc đó lúc tắt đèn vào ban ngày.';
    target.instagram_caption = 'Cùng một góc bàn, thử nhìn lúc bật đèn rồi lúc tắt đèn. Nhớ để ý cả bức tường bên ngoài cửa sổ nữa nhé.';
    target.threads_caption = 'Nếu chỉ rảnh đi xem phòng sau giờ làm, bạn kiểm tra ánh sáng ban ngày bằng cách nào. Mình thấy đây là phần dễ bỏ sót nhất.';
  }
  return target;
}

  const raw = await callGemini(prompt, SYSTEM_PERSONA);
  const cleanJson = (raw || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    const parsed = JSON.parse(cleanJson);
    const archPrompt = promptArchitect.buildArchitecturalPrompt({
      prompt: parsed.visual_prompt,
      topic: `${topic} ${parsed.title || ''}`,
      title: parsed.title || topic
    });
    const veoPrompt = promptArchitect.buildVeoVideoPrompt({
      topic: `${topic} ${parsed.title || ''}`,
      title: parsed.title,
      hook: parsed.hook
    });

    const result = {
      ...parsed,
      pattern_ref: patternRef || null,
      evidence_refs: evidenceRefs || [],
      facebook_caption: parsed.facebook_caption || `${parsed.hook || ''}\n\n${parsed.body || ''}`.trim(),
      instagram_caption: parsed.instagram_caption || `${parsed.hook || ''}\n\n${parsed.body || ''}`.trim(),
      threads_caption: parsed.threads_caption || parsed.facebook_caption || `${parsed.hook || ''}\n\n${parsed.body || ''}`.trim(),
      visual_prompt: archPrompt.prompt,
      space_archetype_id: archPrompt.archetypeId,
      space_archetype_name: archPrompt.archetypeName,
      video_prompt: parsed.video_prompt && !promptArchitect.isLegacyPlaceholder(parsed.video_prompt) ? parsed.video_prompt : veoPrompt
    };
    if (process.env.OFFLINE_MODE === 'true' || !process.env.GEMINI_API_KEY) {
      applyOfflinePatternCaptions(result, patternRef);
    }
    return result;
  } catch (e) {
    if (process.env.OFFLINE_MODE === 'true') {
      const fallback = JSON.parse(generateLocalFallback(topic));
      applyOfflinePatternCaptions(fallback, patternRef);
      fallback.pattern_ref = patternRef || null;
      fallback.evidence_refs = evidenceRefs || [];
      return fallback;
    }
    throw e;
  }
}

/**
 * Tạo kịch bản ShortVideo Room Tour (9:16) cho Facebook Reels, Instagram Reels & Threads
 */
async function generateVideoScript({
  concept,
  durationSeconds = 20,
  channelBrief = null,
  renterQuestion = null,
  patternRef = null,
  patternMechanic = null,
  evidenceRefs = [],
  requiredAsset = null,
  skillContext = null
}) {
  const extraGuide = [
    renterQuestion ? `Câu hỏi người thuê: ${renterQuestion}` : null,
    patternMechanic ? `Cơ chế hình ảnh (${patternRef || 'pattern'}): ${patternMechanic}` : null,
    requiredAsset ? `Tư liệu yêu cầu: ${requiredAsset}` : null,
    channelBrief && channelBrief.instagram ? `Trọng tâm IG Reel: ${channelBrief.instagram}` : null,
    skillContext && skillContext.skillVersion ? `Kỹ năng: ${skillContext.skillVersion}` : null
  ].filter(Boolean).join('\n');

  const prompt = `Hãy tạo kịch bản chi tiết cho video ngắn Room Tour hướng khách thuê thời lượng 8-12 giây định dạng Reels 9:16 (Facebook Reels, Instagram Reels, Threads).
Ý tưởng: "${concept}"
${extraGuide ? `${extraGuide}\n` : ''}QUY TẮC CỐT LÕI:
- Video phải giúp người đi thuê nhìn rõ chi tiết thực tế đáng kiểm tra (ánh sáng tự nhiên qua cửa sổ, bố cục tủ đồ/bàn làm việc, khu bếp hoặc nhà vệ sinh khô ráo, góc nghỉ ngơi sạch thoáng).
- Bối cảnh trong "visual_action" và "veo_prompt" BẮT BUỘC là căn phòng cho thuê thực tế tại Việt Nam SẠCH SẼ, NGĂN NẮP, SÁNG THOÁNG (TUYỆT ĐỐI KHÔNG mô tả phòng bẩn, ẩm mốc, bừa bộn).
- Không chèn chữ rối mắt, không nhắc tên thương hiệu, không giá cả, không CTA quảng cáo.

Yêu cầu xuất ra JSON hợp lệ với đúng 3 nhịp cảnh (0-3s, 3-6s, 6-9s):
{
  "title": "Tiêu đề ngắn 1 câu",
  "total_seconds": 9,
  "hook_3s": "Khung hình mở cửa đón ánh sáng ấn tượng trong 3s đầu",
  "timeline": [
    {
      "start_sec": 0,
      "end_sec": 3,
      "visual_action": "English camera direction for beat 1: doorway reveal into bright clean room",
      "customer_check_point": "Chi tiết người thuê cần nhìn ở cảnh 1",
      "voiceover": "Lời dẫn ngắn gọn bình dân",
      "onscreen_text": ""
    },
    {
      "start_sec": 3,
      "end_sec": 6,
      "visual_action": "English camera direction for beat 2: smooth pan across functional living/desk/wardrobe/kitchen area",
      "customer_check_point": "Chi tiết người thuê cần nhìn ở cảnh 2",
      "voiceover": "Lời dẫn ngắn gọn bình dân",
      "onscreen_text": ""
    },
    {
      "start_sec": 6,
      "end_sec": 9,
      "visual_action": "English camera direction for beat 3: calming sunlit window and tidy bed perspective",
      "customer_check_point": "Chi tiết người thuê cần nhìn ở cảnh 3",
      "voiceover": "Lời dẫn ngắn gọn bình dân",
      "onscreen_text": ""
    }
  ],
  "soundtrack_style": "Nhạc nền lo-fi / acoustic ấm áp không lời",
  "veo_prompt": "Detailed English continuous 9:16 vertical handheld gimbal room tour prompt through a clean bright realistic Vietnamese rental apartment, natural daylight, tidy furniture, spotless walls, peaceful ambient sound, no text, no watermark, no overlays",
  "call_to_action": ""
}`;

function applyOfflinePatternCaptions(target, patternRef) {
  if (!target || !patternRef) return target;
  if (String(patternRef).startsWith('P02')) {
    target.facebook_caption = 'Tiền phòng ghi một dòng mà cuối tháng có khi phải cộng thêm mấy khoản. Lúc đi xem nên hỏi rõ khoản nào tính theo người, khoản nào tính theo cả phòng.';
    target.instagram_caption = 'Chia tờ giấy làm ba ô cho tiền tính theo phòng, theo người và theo số dùng. Đến cuối buổi xem sẽ dễ thấy ô nào còn bỏ trống.';
    target.threads_caption = 'Ở ghép hai người, bạn thường hỏi khoản nào trước khi tính tiền mỗi tháng. Có những khoản nhìn qua cứ tưởng cả phòng chỉ đóng một lần.';
  } else if (String(patternRef).startsWith('P01')) {
    target.facebook_caption = 'Lúc đi xem buổi tối, góc kê bàn trông sáng vì đèn đang bật. Muốn biết ban ngày ngồi làm có đủ sáng không, thử xin một đoạn quay đúng góc đó lúc tắt đèn vào ban ngày.';
    target.instagram_caption = 'Cùng một góc bàn, thử nhìn lúc bật đèn rồi lúc tắt đèn. Nhớ để ý cả bức tường bên ngoài cửa sổ nữa nhé.';
    target.threads_caption = 'Nếu chỉ rảnh đi xem phòng sau giờ làm, bạn kiểm tra ánh sáng ban ngày bằng cách nào. Mình thấy đây là phần dễ bỏ sót nhất.';
  }
  return target;
}

  const raw = await callGemini(prompt, SYSTEM_PERSONA);
  const cleanJson = (raw || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleanJson);
  } catch (e) {
    if (process.env.OFFLINE_MODE === 'true') {
      return JSON.parse(generateLocalFallback('video ngắn Room Tour ' + concept));
    }
    throw new Error(`Gemini trả về kịch bản video không hợp lệ (${e.message}) — bỏ slot.`);
  }
}

module.exports = {
  callGemini,
  generatePost,
  generateVideoScript
};
