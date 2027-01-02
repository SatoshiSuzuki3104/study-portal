// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "NexusStepsCore",
    platforms: [.iOS(.v17), .macOS(.v13)],
    products: [.library(name: "NexusStepsCore", targets: ["NexusStepsCore"])],
    targets: [
        .target(name: "NexusStepsCore", path: "Core"),
        .testTarget(name: "NexusStepsCoreTests", dependencies: ["NexusStepsCore"], path: "CoreTests")
    ]
)
