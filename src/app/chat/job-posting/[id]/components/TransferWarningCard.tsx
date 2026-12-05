export function isTransferWarningText(text: string) {
  if (/국민|신한|농협|기업|카카오|카뱅|토스|케이뱅크|새마을|신협|우체국|씨티|수협|증권|계좌|이체|입금|송금|(?:^|[^a-z])(?:KB|NH|IBK|SC)(?:[^a-z]|$)/i.test(text)) return true;
  return [text.replace(/-/g, ''), text.replace(/[- ]/g, '')].some(value =>
    (value.match(/\d+/g) ?? []).some(digits => digits.length >= 10 && digits.length <= 16 && !digits.startsWith('010'))
  );
}

export function TransferWarningCard() {
  return <aside style={{margin: '0 16px', border: '1px solid #dfe2e7', borderRadius:16, padding:16, background:'white',color:'#2f343c'}}>
    <strong>계좌이체 주의</strong>
    <p style={{fontSize:13,lineHeight:'20px'}}>사기 예방을 위해 <b>네이버 예약</b> 사용을 권장드리며, 불가피하게 계좌이체 시 해당 매장의 <b>네이버 톡톡</b> 혹은 <b>매장 전화</b>를 통해 <u>실제 근무 및 모델작업 진행 여부</u>를 꼭 확인해주세요.</p>
  </aside>;
}
