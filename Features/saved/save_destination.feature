Feature: Save a destination
  As a visitor
  I want to save a destination from Explore
  So that I can find it again later

  Scenario: Save an unsaved destination from the Explore page
    Given user is on the Explore page
    And the destination has not been saved
    When user clicks the heart button directly on the "Aek Rangat Pangururan" destination card
    Then user can see that the heart button turns red
    When user opens the Saved page
    Then user can see the selected destination on the Saved page

  @SAVED_002
  Scenario: Save an unsaved destination from the destination details page
    Given user is on the Explore page
    And the destination has not been saved
    When user clicks the "Aek Rangat Pangururan" destination card
    And user is redirected to the destination details page
    And user clicks the heart button on the destination details page
    Then user can see that the heart button turns red
    When user opens the Saved page
    Then user can see the selected destination on the Saved page

  @SAVED_003
  Scenario: Unsave a saved destination from the Explore page
    Given user is on the Explore page
    And the "Aek Rangat Pangururan" destination has already been saved
    When user clicks the heart button on the "Aek Rangat Pangururan" destination card
    Then user can see that the heart icon changes to its unsaved state
    When user clicks the Saved page on the left sidebar
    Then user can no longer see the selected destination on the Saved page

  @SAVED_004
  Scenario: Unsave a saved destination from the destination details page
    Given user is on the Explore page
    And the "Aek Rangat Pangururan" destination has already been saved
    When user clicks the "Aek Rangat Pangururan" destination card
    Then the destination details page is displayed
    When user clicks the heart button
    Then the heart icon changes to its unsaved state
    When user navigates to the Saved page
    Then the selected destination is no longer displayed on the Saved page

  @SAVED_005
  Scenario: Unsave a saved destination from the Saved page
    Given user is on the Saved page
    And the "Aek Rangat Pangururan" destination has already been saved
    When user clicks the heart button on the "Aek Rangat Pangururan" destination card in the Saved page
    Then the heart icon changes to its unsaved state
    And the selected destination is removed from the Saved page

  @SAVED_006
  Scenario: View a saved destination from the Saved page
    Given user is on the Explore page
    And user has saved the destination "Aek Rangat Pangururan"
    When user clicks the Saved page on the left sidebar
    Then the Saved page is displayed successfully
    And user can see the selected destination on the Saved page

  @SAVED_007
  Scenario: View the empty Saved page when no destinations are saved
    Given user is on the Explore page
    And the interface language is English
    And user has no saved destinations
    When user clicks the Saved page on the left sidebar
    Then the Saved page is displayed successfully
    And the Saved page displays the "No saved destinations yet" empty-state message
    And the "Browse Destinations" button is displayed
