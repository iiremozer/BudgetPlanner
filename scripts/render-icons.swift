import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// public/defter.svg'deki şekilleri (circle, line, rect, path A) okuyup çizer:
// ikonun tek kaynağı SVG, PNG'ler ondan üretilir.
func hex(_ s: String, _ a: CGFloat = 1) -> CGColor {
    let v = UInt32(s.dropFirst(), radix: 16)!
    return CGColor(red: CGFloat((v >> 16) & 255) / 255, green: CGFloat((v >> 8) & 255) / 255,
                   blue: CGFloat(v & 255) / 255, alpha: a)
}
func attrs(_ el: String) -> [String: String] {
    var d: [String: String] = [:]
    let re = try! NSRegularExpression(pattern: "([a-z-]+)=\"([^\"]*)\"")
    for m in re.matches(in: el, range: NSRange(el.startIndex..., in: el)) {
        d[String(el[Range(m.range(at: 1), in: el)!])] = String(el[Range(m.range(at: 2), in: el)!])
    }
    return d
}
let repo = CommandLine.arguments[1]
let svg = try! String(contentsOfFile: "\(repo)/public/defter.svg", encoding: .utf8)
let elements = svg.components(separatedBy: "\n").map { $0.trimmingCharacters(in: .whitespaces) }
    .filter { $0.hasPrefix("<circle") || $0.hasPrefix("<rect") || $0.hasPrefix("<line") || $0.hasPrefix("<path") }

func render(_ out: String, size: Int, tile: Bool, canvas: String?, scale: CGFloat = 1) {
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    let S = CGFloat(size)
    ctx.setFillColor(hex(canvas ?? "#f6efe6")); ctx.fill(CGRect(x: 0, y: 0, width: S, height: S))
    let k = S / 512 * scale, off = (S - 512 * k) / 2
    func X(_ v: String?) -> CGFloat { off + CGFloat(Double(v ?? "0")!) * k }
    func Y(_ v: String?) -> CGFloat { S - (off + CGFloat(Double(v ?? "0")!) * k) }
    func L(_ v: String?) -> CGFloat { CGFloat(Double(v ?? "0")!) * k }
    for el in elements {
        let a = attrs(el)
        let alpha = CGFloat(Double(a["stroke-opacity"] ?? "1")!)
        if el.hasPrefix("<rect") {
            if a["x"] == nil { continue } // zemin karosu: kare olarak zaten boyandı
            let r = CGRect(x: X(a["x"]), y: Y(a["y"]) - L(a["height"]), width: L(a["width"]), height: L(a["height"]))
            ctx.addPath(CGPath(roundedRect: r, cornerWidth: L(a["rx"]), cornerHeight: L(a["rx"]), transform: nil))
            ctx.setFillColor(hex(a["fill"]!)); ctx.fillPath()
        } else if el.hasPrefix("<circle") {
            let r = L(a["r"]); let rect = CGRect(x: X(a["cx"]) - r, y: Y(a["cy"]) - r, width: 2 * r, height: 2 * r)
            if a["fill"] == "none" {
                ctx.setStrokeColor(hex(a["stroke"]!, alpha)); ctx.setLineWidth(L(a["stroke-width"])); ctx.strokeEllipse(in: rect)
            } else { ctx.setFillColor(hex(a["fill"]!)); ctx.fillEllipse(in: rect) }
        } else if el.hasPrefix("<line") {
            ctx.setStrokeColor(hex(a["stroke"]!, alpha)); ctx.setLineWidth(L(a["stroke-width"])); ctx.setLineCap(.round)
            ctx.move(to: CGPoint(x: X(a["x1"]), y: Y(a["y1"]))); ctx.addLine(to: CGPoint(x: X(a["x2"]), y: Y(a["y2"]))); ctx.strokePath()
        } else if el.hasPrefix("<path") {
            // "M x1 y1 A r r 0 0 1 x2 y2" — kısa yay, saat yönünde (SVG'de)
            let n = a["d"]!.split(separator: " ").compactMap { Double($0) }
            let (x1, y1, r, x2, y2) = (n[0], n[1], n[2], n[7], n[8])
            // merkez: yarıçap ve iki noktadan, sweep=1 için
            let mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1
            let q = (dx * dx + dy * dy).squareRoot(), h = (r * r - q * q / 4).squareRoot()
            let cx = mx - h * dy / q, cy = my + h * dx / q
            let c = CGPoint(x: X(String(cx)), y: Y(String(cy)))
            let a1 = -atan2(y1 - cy, x1 - cx), a2 = -atan2(y2 - cy, x2 - cx)
            ctx.setStrokeColor(hex(a["stroke"]!, alpha)); ctx.setLineWidth(L(a["stroke-width"])); ctx.setLineCap(.round)
            ctx.addArc(center: c, radius: L(String(r)), startAngle: CGFloat(a1), endAngle: CGFloat(a2), clockwise: true)
            ctx.strokePath()
        }
    }
    let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: out) as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, ctx.makeImage()!, nil); CGImageDestinationFinalize(dest)
}
let pub = "\(repo)/public", ios = "\(repo)/ios/App/App/Assets.xcassets"
render("\(ios)/AppIcon.appiconset/AppIcon-512@2x.png", size: 1024, tile: true, canvas: nil)
for s in [180, 192, 512] { render("\(pub)/defter-\(s).png", size: s, tile: true, canvas: nil) }
// Açılış: ikonun kendisi uygulama zemininde, ekranda ~150pt.
render("\(ios)/Splash.imageset/splash.png", size: 2732, tile: false, canvas: "#fbf8f6", scale: 0.17)
render("\(ios)/Splash.imageset/splash-dark.png", size: 2732, tile: false, canvas: "#151314", scale: 0.17)
