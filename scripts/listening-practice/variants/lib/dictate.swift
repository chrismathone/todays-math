// 기기 안 영어 받아쓰기 — 소리 파일마다 한 줄 JSON {"file":…,"text":…} 또는 {"file":…,"error":…}.
// 🔴 언어 자료 내려받기(AssetInventory.assetInstallationRequest)를 부르지 않는다. 자료가 없으면 오류로 끝난다.
// 소리는 밖으로 나가지 않는다(SpeechAnalyzer 는 기기 안에서만 돈다). 짓기: swiftc -parse-as-library dictate.swift -o dictate
import AVFoundation
import Foundation
import Speech

@main struct Dictate {
  static func hear(_ path: String) async throws -> String {
    let transcriber = DictationTranscriber(
      locale: Locale(identifier: "en_US"), preset: .longDictation)
    let file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
    let analyzer = SpeechAnalyzer(modules: [transcriber])
    let heard = Task {
      var text = ""
      for try await result in transcriber.results { text += String(result.text.characters) }
      return text
    }
    if let end = try await analyzer.analyzeSequence(from: file) {
      try await analyzer.finalizeAndFinish(through: end)
    } else {
      await analyzer.cancelAndFinishNow()
    }
    return try await heard.value
  }

  static func main() async {
    for path in CommandLine.arguments.dropFirst() {
      var line = ["file": path]
      do { line["text"] = try await hear(path) } catch { line["error"] = "\(error)" }
      let data = try! JSONSerialization.data(withJSONObject: line, options: [.sortedKeys, .withoutEscapingSlashes])
      print(String(decoding: data, as: UTF8.self))
      fflush(stdout)
    }
  }
}
