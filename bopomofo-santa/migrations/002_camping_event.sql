-- Rebrand the single-row event for the camping exchange if it still carries the
-- Christmas demo defaults (or a blank first install that used the old seed).
update event
   set title = '第一屆露營注音交換禮物大會',
       tagline = '選一樣想收到的禮物，拆成用途與名稱的注音暗號。抽到誰，就負責破解並準備。',
       deadline = '報名截止前（主辦另行公告）',
       draw_date = '抽籤日（主辦另行公告）',
       exchange_date = '露營現場交換',
       budget = 'NT$1,000～1,500',
       revision = revision + 1
 where id = 1
   and (
     title = 'ㄅㄆㄇ聖誕收訊站'
     or budget = 'NT$600–1,000'
   );
