export function applyRequestSocialMetadata(
  html: string,
  origin: string,
  pathname: string,
): string {
  const isRobotPay = pathname.replace(/\/+$/, "") === "/robotpay";
  const imagePath = isRobotPay ? "/scotgold-og.jpg" : "/bcb-farm-og.jpg";
  const imageUrl = new URL(imagePath, origin).toString();
  const pageUrl = new URL(pathname, origin).toString();

  let withRequestMetadata = html
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${pageUrl}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${imageUrl}$2`)
    .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${imageUrl}$2`);

  if (isRobotPay) {
    const previousDescription =
      "Scotgold Resources Ltd. is a Scottish gold exploration company focused on the Cononish mine in the Scottish Highlands.";
    const previousImageAlt = "Scotgold Resources Ltd. — exploration aurifère en Écosse";
    withRequestMetadata = withRequestMetadata
      .replace(/(<meta name="description" content=")[^"]*(")/, `$1${previousDescription}$2`)
      .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${previousDescription}$2`)
      .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${previousDescription}$2`)
      .replace(/(<meta property="og:site_name" content=")[^"]*(")/, '$1Scotgold Resources Ltd.$2')
      .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${previousImageAlt}$2`)
      .replace(/(<meta name="twitter:image:alt" content=")[^"]*(")/, `$1${previousImageAlt}$2`);
  }

  const canonicalTag = `<link rel="canonical" href="${pageUrl}" />`;
  return /<link rel="canonical" href="[^"]*"/.test(withRequestMetadata)
    ? withRequestMetadata.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, canonicalTag)
    : withRequestMetadata.replace("</head>", `  ${canonicalTag}\n  </head>`);
}
