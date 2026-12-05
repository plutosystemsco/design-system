// Read the text in each PNG with macOS Vision, accurate level, English.
// Build: clang -fobjc-arc -framework Foundation -framework Vision -framework AppKit ocr.m -o ocr
// Usage: ocr <png> [...]   Prints "<file>\t<text>" per image, the
// recognised lines joined by " / ", top to bottom.
#import <AppKit/AppKit.h>
#import <Foundation/Foundation.h>
#import <Vision/Vision.h>

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    for (int i = 1; i < argc; i++) {
      NSString *path = [NSString stringWithUTF8String:argv[i]];
      NSImage *image = [[NSImage alloc] initWithContentsOfFile:path];
      CGImageRef cg = [image CGImageForProposedRect:NULL context:nil hints:nil];
      if (!cg) {
        printf("%s\t<unreadable>\n", argv[i]);
        continue;
      }
      VNRecognizeTextRequest *request = [[VNRecognizeTextRequest alloc] init];
      request.recognitionLevel = VNRequestTextRecognitionLevelAccurate;
      request.recognitionLanguages = @[ @"en-US" ];
      request.usesLanguageCorrection = NO;
      VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithCGImage:cg options:@{}];
      NSError *error = nil;
      [handler performRequests:@[ request ] error:&error];
      NSArray *results = [request.results sortedArrayUsingComparator:^NSComparisonResult(
                                              VNRecognizedTextObservation *a, VNRecognizedTextObservation *b) {
        CGFloat ya = CGRectGetMidY(a.boundingBox), yb = CGRectGetMidY(b.boundingBox);
        return ya > yb ? NSOrderedAscending : (ya < yb ? NSOrderedDescending : NSOrderedSame);
      }];
      NSMutableArray *lines = [NSMutableArray array];
      for (VNRecognizedTextObservation *obs in results) {
        VNRecognizedText *top = [[obs topCandidates:1] firstObject];
        if (top) [lines addObject:top.string];
      }
      printf("%s\t%s\n", argv[i], [[lines componentsJoinedByString:@" / "] UTF8String]);
    }
  }
  return 0;
}
