Feature: Home page
  As a visitor
  I want to view the SamosirGo home page
  So that I can explore Samosir

  Scenario: Verify the home page is displayed successfully
    Given user has access to a web browser
    And user has an internet connection
    When user opens the website URL
    And user observe the home page content
    Then homepage is displayed successfully
    And the product name Explore Samosir is visible
    And the tagline is displayed
    And the explore CTA is visible

  Scenario: Redirect to the explore page using the Browse all places CTA
    Given user is on the home page
    When user clicks the "Browse all places" CTA
    Then User is successfully redirected to the explore page
    And the URL changes to "/explore"

  Scenario: Redirect to the map page using the Open map CTA
    Given user is on the home page
    When user clicks the "Open map" CTA
    Then User is successfully redirected to the map page
    And the URL changes to "/map"